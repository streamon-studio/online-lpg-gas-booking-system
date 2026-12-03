const express = require("express");
const { readData, mutate, nextId, nextConsumerNo, sanitizeCustomer } = require("../db/store");
const { createSeedData, hashPassword } = require("../db/seed");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();
router.use(requireAdmin);

router.get("/dashboard", (req, res) => {
  const db = readData();
  const stats = {
    totalBookings: db.bookings.length,
    pendingBookings: db.bookings.filter((b) => b.status === "Pending").length,
    outForDelivery: db.bookings.filter((b) => b.status === "Out for Delivery").length,
    deliveredBookings: db.bookings.filter((b) => b.status === "Delivered").length,
    pendingConnections: db.connections.filter((c) => c.status === "Pending").length,
    totalCustomers: db.customers.length,
    totalStock: db.cylinders.reduce((sum, c) => sum + (c.stock || 0), 0),
    revenue: db.bookings
      .filter((b) => b.status !== "Cancelled")
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0)
  };

  res.json({
    stats,
    cylinders: db.cylinders,
    bookings: db.bookings,
    connections: db.connections,
    customers: db.customers.map(sanitizeCustomer),
    staff: db.staff
  });
});

router.patch("/bookings/:id", async (req, res, next) => {
  try {
    const id = req.params.id;
    const updates = req.body || {};

    const updated = await mutate((db) => {
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) {
        const err = new Error("Booking not found.");
        err.status = 404;
        throw err;
      }

      const prevStatus = booking.status;
      const nextStatus = updates.status || booking.status;

      if (prevStatus !== "Cancelled" && nextStatus === "Cancelled") {
        const cyl = db.cylinders.find((c) => c.id === booking.cylinderId);
        if (cyl) cyl.stock += booking.quantity;
      } else if (prevStatus === "Cancelled" && nextStatus !== "Cancelled") {
        const cyl = db.cylinders.find((c) => c.id === booking.cylinderId);
        if (cyl && cyl.stock >= booking.quantity) {
          cyl.stock -= booking.quantity;
        }
      }

      booking.status = nextStatus;
      if (typeof updates.deliveryStaff === "string") booking.deliveryStaff = updates.deliveryStaff;
      if (typeof updates.paymentStatus === "string") booking.paymentStatus = updates.paymentStatus;
      if (typeof updates.remarks === "string") booking.remarks = updates.remarks;
      booking.updatedAt = new Date().toISOString();
      return booking;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete("/bookings/:id", async (req, res, next) => {
  try {
    const id = req.params.id;
    await mutate((db) => {
      const idx = db.bookings.findIndex((b) => b.id === id);
      if (idx === -1) {
        const err = new Error("Booking not found.");
        err.status = 404;
        throw err;
      }
      const removed = db.bookings[idx];
      if (removed.status !== "Delivered" && removed.status !== "Cancelled") {
        const cyl = db.cylinders.find((c) => c.id === removed.cylinderId);
        if (cyl) cyl.stock += removed.quantity;
      }
      db.bookings.splice(idx, 1);
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch("/cylinders/:id", async (req, res, next) => {
  try {
    const id = req.params.id;
    const { price, stock, deliveryWindow } = req.body || {};

    const updated = await mutate((db) => {
      const cyl = db.cylinders.find((c) => c.id === id);
      if (!cyl) {
        const err = new Error("Cylinder type not found.");
        err.status = 404;
        throw err;
      }
      if (price !== undefined) cyl.price = Math.max(1, Number(price));
      if (stock !== undefined) cyl.stock = Math.max(0, parseInt(stock, 10));
      if (deliveryWindow !== undefined) cyl.deliveryWindow = String(deliveryWindow).trim();
      return cyl;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch("/connections/:id", async (req, res, next) => {
  try {
    const id = req.params.id;
    const { action, remarks } = req.body || {};
    if (action !== "Approved" && action !== "Rejected") {
      return res.status(400).json({ error: "Action must be Approved or Rejected." });
    }

    const updated = await mutate((db) => {
      const conn = db.connections.find((c) => c.id === id);
      if (!conn) {
        const err = new Error("Connection application not found.");
        err.status = 404;
        throw err;
      }
      if (conn.status !== "Pending") {
        const err = new Error("Application has already been reviewed.");
        err.status = 400;
        throw err;
      }

      if (action === "Approved") {
        const consumerNo = nextConsumerNo(db.customers);
        conn.status = "Approved";
        conn.assignedConsumerNo = consumerNo;
        conn.adminRemarks = remarks || "KYC verified and consumer ID issued.";

        const exists = db.customers.some(
          (c) => c.email.toLowerCase() === conn.email.toLowerCase()
        );
        if (!exists) {
          db.customers.push({
            id: nextId(db.customers, "CUST-", 101),
            consumerNo,
            name: conn.applicantName,
            email: conn.email || `${consumerNo.toLowerCase()}@metrolpg.example`,
            phone: conn.phone,
            address: conn.address,
            pincode: conn.pincode,
            connectionType: conn.connectionType,
            passwordHash: hashPassword("user123"),
            createdAt: new Date().toISOString()
          });
        }
      } else {
        conn.status = "Rejected";
        conn.adminRemarks = remarks || "Documents incomplete. Please re-apply.";
      }

      return conn;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post("/customers", async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.phone || !body.email || !body.address) {
      return res.status(400).json({ error: "Name, phone, email, and address are required." });
    }

    const created = await mutate((db) => {
      const cleanEmail = String(body.email).trim().toLowerCase();
      if (db.customers.some((c) => c.email.toLowerCase() === cleanEmail)) {
        const err = new Error("A customer with this email already exists.");
        err.status = 409;
        throw err;
      }

      const customer = {
        id: nextId(db.customers, "CUST-", 101),
        consumerNo: nextConsumerNo(db.customers),
        name: String(body.name).trim(),
        email: cleanEmail,
        phone: String(body.phone).trim(),
        address: String(body.address).trim(),
        pincode: String(body.pincode || "").trim(),
        connectionType: body.connectionType || "Domestic 14.2 kg",
        passwordHash: hashPassword(body.password || "user123"),
        createdAt: new Date().toISOString()
      };

      db.customers.push(customer);
      return sanitizeCustomer(customer);
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.post("/staff", async (req, res, next) => {
  try {
    const { name, phone, zone } = req.body || {};
    if (!name || !phone || !zone) {
      return res.status(400).json({ error: "Name, phone, and zone are required." });
    }

    const created = await mutate((db) => {
      const member = {
        id: nextId(db.staff, "STF-", 1),
        name: String(name).trim(),
        phone: String(phone).trim(),
        zone: String(zone).trim(),
        active: true
      };
      db.staff.push(member);
      return member;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch("/staff/:id/toggle", async (req, res, next) => {
  try {
    const id = req.params.id;
    const updated = await mutate((db) => {
      const member = db.staff.find((s) => s.id === id);
      if (!member) {
        const err = new Error("Staff member not found.");
        err.status = 404;
        throw err;
      }
      member.active = !member.active;
      return member;
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post("/reset", async (req, res, next) => {
  try {
    await mutate((db) => {
      const fresh = createSeedData();
      db.cylinders = fresh.cylinders;
      db.customers = fresh.customers;
      db.bookings = fresh.bookings;
      db.connections = fresh.connections;
      db.staff = fresh.staff;
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
