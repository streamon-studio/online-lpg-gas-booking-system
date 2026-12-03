const crypto = require("crypto");

function hashPassword(plainText) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(plainText), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(plainText, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, keyHex] = stored.split(":");
  const derived = crypto.scryptSync(String(plainText), salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createSeedData() {
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();
  const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString();

  return {
    cylinders: [
      {
        id: "cyl-14",
        code: "14.2KG",
        name: "14.2 kg Domestic Cylinder",
        category: "Domestic",
        weightKg: 14.2,
        price: 903,
        stock: 84,
        deliveryWindow: "1 - 2 Working Days",
        description: "Standard household cooking LPG refill cylinder."
      },
      {
        id: "cyl-5",
        code: "5KG",
        name: "5 kg Mini Portable (FTL)",
        category: "Domestic",
        weightKg: 5,
        price: 355,
        stock: 42,
        deliveryWindow: "Same / Next Day",
        description: "Compact free-trade cylinder for small households and students."
      },
      {
        id: "cyl-19",
        code: "19KG",
        name: "19 kg Commercial Cylinder",
        category: "Commercial",
        weightKg: 19,
        price: 1768,
        stock: 29,
        deliveryWindow: "Same Day Dispatch",
        description: "Heavy-duty LPG cylinder for restaurants, bakeries, and canteens."
      }
    ],
    customers: [
      {
        id: "CUST-101",
        consumerNo: "CN-100101",
        name: "Ravi Kumar",
        email: "ravi@example.com",
        phone: "9876543210",
        address: "42 Gandhi Nagar, Lane 3, Sector 4",
        pincode: "400001",
        connectionType: "Domestic 14.2 kg",
        passwordHash: hashPassword("user123"),
        createdAt: twoDaysAgo
      },
      {
        id: "CUST-102",
        consumerNo: "CN-100102",
        name: "Anita Sharma",
        email: "anita@example.com",
        phone: "9811223344",
        address: "105 Rosewood Apartments, Station Road",
        pincode: "400004",
        connectionType: "Domestic 14.2 kg",
        passwordHash: hashPassword("user123"),
        createdAt: twoDaysAgo
      }
    ],
    bookings: [
      {
        id: "LPG-2026-1001",
        consumerNo: "CN-100101",
        customerName: "Ravi Kumar",
        phone: "9876543210",
        address: "42 Gandhi Nagar, Lane 3, Sector 4",
        pincode: "400001",
        cylinderId: "cyl-14",
        cylinderName: "14.2 kg Domestic Cylinder",
        quantity: 1,
        unitPrice: 903,
        totalAmount: 903,
        deliverySlot: "Morning (8 AM - 12 PM)",
        paymentMode: "Cash on Delivery",
        paymentStatus: "Paid",
        status: "Delivered",
        deliveryStaff: "Ramesh Verma",
        remarks: "Delivered and verified with consumer signature.",
        createdAt: twoDaysAgo,
        updatedAt: dayAgo
      },
      {
        id: "LPG-2026-1002",
        consumerNo: "CN-100102",
        customerName: "Anita Sharma",
        phone: "9811223344",
        address: "105 Rosewood Apartments, Station Road",
        pincode: "400004",
        cylinderId: "cyl-14",
        cylinderName: "14.2 kg Domestic Cylinder",
        quantity: 1,
        unitPrice: 903,
        totalAmount: 903,
        deliverySlot: "Afternoon (12 PM - 4 PM)",
        paymentMode: "UPI on Delivery",
        paymentStatus: "Pending",
        status: "Out for Delivery",
        deliveryStaff: "Suresh Patel",
        remarks: "Dispatched from godown in morning van.",
        createdAt: dayAgo,
        updatedAt: threeHoursAgo
      },
      {
        id: "LPG-2026-1003",
        consumerNo: "CN-100101",
        customerName: "Ravi Kumar",
        phone: "9876543210",
        address: "42 Gandhi Nagar, Lane 3, Sector 4",
        pincode: "400001",
        cylinderId: "cyl-5",
        cylinderName: "5 kg Mini Portable (FTL)",
        quantity: 1,
        unitPrice: 355,
        totalAmount: 355,
        deliverySlot: "Evening (4 PM - 8 PM)",
        paymentMode: "Online Paid",
        paymentStatus: "Paid",
        status: "Pending",
        deliveryStaff: "",
        remarks: "Awaiting agency confirmation.",
        createdAt: threeHoursAgo,
        updatedAt: threeHoursAgo
      }
    ],
    connections: [
      {
        id: "CONN-2026-201",
        applicantName: "Meera Nair",
        phone: "9845012345",
        email: "meera@example.com",
        idType: "Aadhaar Card",
        idLast4: "4821",
        connectionType: "Domestic 14.2 kg",
        packageType: "Single Cylinder + Regulator",
        address: "18 Lake View Colony, Near Park",
        pincode: "400012",
        status: "Pending",
        assignedConsumerNo: "",
        adminRemarks: "",
        createdAt: dayAgo
      }
    ],
    staff: [
      { id: "STF-1", name: "Ramesh Verma", phone: "9820011101", zone: "Sector 1 - 4", active: true },
      { id: "STF-2", name: "Suresh Patel", phone: "9820011102", zone: "Station Road & East", active: true },
      { id: "STF-3", name: "Vikram Singh", phone: "9820011103", zone: "Market & Commercial", active: true }
    ]
  };
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSeedData
};
