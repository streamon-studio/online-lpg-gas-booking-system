const express = require("express");
const { readData, mutate, nextId } = require("../db/store");
const { requireCustomer } = require("../middleware/auth");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "metro-lpg-backend",
    timestamp: new Date().toISOString()
  });
});

router.get("/cylinders", (req, res) => {
  const db = readData();
  res.json(db.cylinders);
});

router.post("/bookings", async (req, res, next) => {
  try {
    const body = req.body || {};
    const customerName = String(body.customerName || "").trim();
    const phone = String(body.phone || "").trim();
    const address = String(body.address || "").trim();
    const pincode = String(body.pincode || "").trim();
    const cylinderId = String(body.cylinderId || "").trim();
    const quantity = parseInt(body.quantity, 10) || 1;

    if (!customerName || !phone || !address || !pincode || !cylinderId) {
      return res.status(400).json({ error: "Please complete all required booking fields." });
    }
    if (quantity < 1 || quantity > 5) {
      return res.status(400).json({ error: "Quantity must be between 1 and 5 cylinders." });
    }

    const booking = await mutate((db) => {
      const cylinder = db.cylinders.find((c) => c.id === cylinderId);
      if (!cylinder) {
        const err = new Error("Selected cylinder type not found.");
        err.status = 404;
        throw err;
      }
      if (cylinder.stock < quantity) {
        const err = new Error(`Insufficient stock for ${cylinder.name}. Available: ${cylinder.stock}`);
        err.status = 400;
        throw err;
      }

      cylinder.stock -= quantity;
      const deliveryFee = Number(process.env.DELIVERY_CHARGE || 0);
      const now = new Date().toISOString();
      const paymentMode = body.paymentMode || "Cash on Delivery";

      const record = {
        id: nextId(db.bookings, "LPG-2026-", 1001),
        consumerNo: String(body.consumerNo || "").trim().toUpperCase() || "WALK-IN",
        customerName,
        phone,
        address,
        pincode,
        cylinderId: cylinder.id,
        cylinderName: cylinder.name,
        quantity,
        unitPrice: cylinder.price,
        totalAmount: cylinder.price * quantity + deliveryFee,
        deliverySlot: body.deliverySlot || "Morning (8 AM - 12 PM)",
        paymentMode,
        paymentStatus: paymentMode === "Online Paid" ? "Paid" : "Pending",
        status: "Pending",
        deliveryStaff: "",
        remarks: "Booking received online.",
        createdAt: now,
        updatedAt: now
      };

      db.bookings.unshift(record);
      return record;
    });

    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
});

router.post("/connections", async (req, res, next) => {
  try {
    const body = req.body || {};
    const applicantName = String(body.applicantName || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const address = String(body.address || "").trim();
    const pincode = String(body.pincode || "").trim();

    if (!applicantName || !phone || !email || !address || !pincode) {
      return res.status(400).json({ error: "Please fill in all required application details." });
    }

    const conn = await mutate((db) => {
      const record = {
        id: nextId(db.connections, "CONN-2026-", 201),
        applicantName,
        phone,
        email,
        idType: body.idType || "Aadhaar Card",
        idLast4: String(body.idLast4 || "").trim(),
        connectionType: body.connectionType || "Domestic 14.2 kg",
        packageType: body.packageType || "Single Cylinder + Regulator",
        address,
        pincode,
        status: "Pending",
        assignedConsumerNo: "",
        adminRemarks: "",
        createdAt: new Date().toISOString()
      };

      db.connections.unshift(record);
      return record;
    });

    res.status(201).json(conn);
  } catch (err) {
    next(err);
  }
});

router.get("/track", (req, res) => {
  const q = String(req.query.q || "").trim().toUpperCase();
  if (!q) {
    return res.status(400).json({ error: "Please provide a reference number or phone number." });
  }

  const db = readData();
  const booking = db.bookings.find((b) => b.id.toUpperCase() === q);
  if (booking) {
    return res.json({ kind: "booking", item: booking });
  }

  const connection = db.connections.find((c) => c.id.toUpperCase() === q);
  if (connection) {
    return res.json({ kind: "connection", item: connection });
  }

  const matches = db.bookings.filter(
    (b) => b.consumerNo.toUpperCase() === q || b.phone === q
  );
  if (matches.length > 0) {
    return res.json({ kind: "list", items: matches });
  }

  return res.json({ kind: "none" });
});

router.get("/customer/bookings", requireCustomer, (req, res) => {
  const db = readData();
  const consumerNo = String(req.customer.consumerNo || "").toUpperCase();
  const list = db.bookings.filter((b) => b.consumerNo.toUpperCase() === consumerNo);
  res.json(list);
});

router.post("/customer/bookings/:id/cancel", requireCustomer, async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const consumerNo = String(req.customer.consumerNo || "").toUpperCase();

    const updated = await mutate((db) => {
      const booking = db.bookings.find(
        (b) => b.id === bookingId && b.consumerNo.toUpperCase() === consumerNo
      );
      if (!booking) {
        const err = new Error("Booking not found for this consumer account.");
        err.status = 404;
        throw err;
      }
      if (booking.status === "Delivered" || booking.status === "Cancelled") {
        const err = new Error(`Cannot cancel a booking that is already ${booking.status}.`);
        err.status = 400;
        throw err;
      }

      const cylinder = db.cylinders.find((c) => c.id === booking.cylinderId);
      if (cylinder) {
        cylinder.stock += booking.quantity;
      }

      booking.status = "Cancelled";
      booking.remarks = "Cancelled by customer.";
      booking.updatedAt = new Date().toISOString();
      return booking;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
