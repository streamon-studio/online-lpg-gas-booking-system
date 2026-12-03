const express = require("express");
const { readData, mutate, nextId, nextConsumerNo, sanitizeCustomer } = require("../db/store");
const { hashPassword, verifyPassword } = require("../db/seed");
const { createToken } = require("../middleware/auth");

const router = express.Router();

router.post("/admin/login", (req, res) => {
  const { username, password } = req.body || {};
  const expectedUser = (process.env.ADMIN_USERNAME || "admin").toLowerCase();
  const expectedEmail = (process.env.ADMIN_EMAIL || "admin@metrolpg.in").toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD || "admin123";

  const providedUser = String(username || "").trim().toLowerCase();
  if (
    (providedUser !== expectedUser && providedUser !== expectedEmail) ||
    String(password || "") !== expectedPassword
  ) {
    return res.status(401).json({ error: "Invalid admin username or password." });
  }

  const token = createToken({ role: "admin", username: expectedUser });
  return res.json({
    token,
    admin: { username: expectedUser, name: "Agency Administrator" }
  });
});

router.post("/customer/login", (req, res) => {
  const { identifier, password } = req.body || {};
  const rawId = String(identifier || "").trim();
  if (!rawId || !password) {
    return res.status(400).json({ error: "Please enter both your ID/email and password." });
  }

  const db = readData();
  const idLower = rawId.toLowerCase();
  const idUpper = rawId.toUpperCase();

  const customer = db.customers.find(
    (c) =>
      c.email.toLowerCase() === idLower ||
      c.consumerNo.toUpperCase() === idUpper ||
      c.phone === rawId
  );

  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    return res.status(401).json({ error: "Invalid consumer credentials." });
  }

  const token = createToken({
    role: "customer",
    customerId: customer.id,
    consumerNo: customer.consumerNo
  });

  return res.json({
    token,
    customer: sanitizeCustomer(customer)
  });
});

router.post("/customer/register", async (req, res, next) => {
  try {
    const { name, email, phone, address, pincode, connectionType, password } = req.body || {};
    if (!name || !email || !phone || !address || !password) {
      return res.status(400).json({ error: "All required registration fields must be filled." });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ error: "Password must be at least 4 characters." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone).trim();

    const created = await mutate((db) => {
      const exists = db.customers.some(
        (c) => c.email.toLowerCase() === cleanEmail || c.phone === cleanPhone
      );
      if (exists) {
        const err = new Error("An account with this email or mobile number already exists.");
        err.status = 409;
        throw err;
      }

      const customer = {
        id: nextId(db.customers, "CUST-", 101),
        consumerNo: nextConsumerNo(db.customers),
        name: String(name).trim(),
        email: cleanEmail,
        phone: cleanPhone,
        address: String(address).trim(),
        pincode: String(pincode || "").trim(),
        connectionType: connectionType || "Domestic 14.2 kg",
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      };

      db.customers.push(customer);
      return sanitizeCustomer(customer);
    });

    const token = createToken({
      role: "customer",
      customerId: created.id,
      consumerNo: created.consumerNo
    });

    return res.status(201).json({ token, customer: created });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
