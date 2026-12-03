// Local browser database fallback so the site works cleanly on GitHub Pages
// even before a remote Express backend URL is connected.
(function (global) {
  var STORAGE_KEY = "metro_lpg_db_v1";
  var CUSTOMER_SESSION_KEY = "metro_lpg_customer_session";
  var ADMIN_SESSION_KEY = "metro_lpg_admin_session";

  function buildSeedData() {
    var now = new Date();
    var dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    var twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();
    var threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString();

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
          password: "user123",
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
          password: "user123",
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

  function loadDB() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var seed = buildSeedData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return JSON.parse(raw);
    } catch (err) {
      return buildSeedData();
    }
  }

  function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function nextNumber(list, prefix, startNum) {
    var max = startNum - 1;
    list.forEach(function (item) {
      var val = item.id || item.consumerNo || "";
      var match = String(val).match(/(\d+)$/);
      if (match) {
        var num = parseInt(match[1], 10);
        if (num > max) max = num;
      }
    });
    return prefix + (max + 1);
  }

  function nextConsumerNo(customers) {
    var max = 100100;
    customers.forEach(function (c) {
      var match = String(c.consumerNo || "").match(/(\d+)$/);
      if (match) {
        var num = parseInt(match[1], 10);
        if (num > max) max = num;
      }
    });
    return "CN-" + (max + 1);
  }

  function stripPassword(customer) {
    var copy = Object.assign({}, customer);
    delete copy.password;
    return copy;
  }

  var LocalStore = {
    reset: function () {
      var seed = buildSeedData();
      saveDB(seed);
      return seed;
    },

    exportData: function () {
      return loadDB();
    },

    importData: function (data) {
      if (!data || !Array.isArray(data.cylinders) || !Array.isArray(data.bookings)) {
        throw new Error("Invalid backup file structure.");
      }
      saveDB(data);
    },

    getCylinders: function () {
      return loadDB().cylinders;
    },

    createBooking: function (payload) {
      var db = loadDB();
      var cyl = db.cylinders.find(function (c) {
        return c.id === payload.cylinderId;
      });
      if (!cyl) {
        throw new Error("Selected cylinder type not found.");
      }
      var qty = parseInt(payload.quantity, 10) || 1;
      if (qty < 1 || qty > 5) {
        throw new Error("Quantity must be between 1 and 5 cylinders.");
      }
      if (cyl.stock < qty) {
        throw new Error("Insufficient stock for " + cyl.name + ". Available: " + cyl.stock);
      }

      cyl.stock -= qty;
      var deliveryFee = (global.APP_CONFIG && global.APP_CONFIG.DELIVERY_CHARGE) || 0;
      var total = cyl.price * qty + deliveryFee;
      var now = new Date().toISOString();

      var booking = {
        id: nextNumber(db.bookings, "LPG-2026-", 1001),
        consumerNo: (payload.consumerNo || "").trim().toUpperCase() || "WALK-IN",
        customerName: (payload.customerName || "").trim(),
        phone: (payload.phone || "").trim(),
        address: (payload.address || "").trim(),
        pincode: (payload.pincode || "").trim(),
        cylinderId: cyl.id,
        cylinderName: cyl.name,
        quantity: qty,
        unitPrice: cyl.price,
        totalAmount: total,
        deliverySlot: payload.deliverySlot || "Morning (8 AM - 12 PM)",
        paymentMode: payload.paymentMode || "Cash on Delivery",
        paymentStatus: payload.paymentMode === "Online Paid" ? "Paid" : "Pending",
        status: "Pending",
        deliveryStaff: "",
        remarks: "Booking received online.",
        createdAt: now,
        updatedAt: now
      };

      db.bookings.unshift(booking);
      saveDB(db);
      return booking;
    },

    createConnection: function (payload) {
      var db = loadDB();
      var now = new Date().toISOString();
      var conn = {
        id: nextNumber(db.connections, "CONN-2026-", 201),
        applicantName: (payload.applicantName || "").trim(),
        phone: (payload.phone || "").trim(),
        email: (payload.email || "").trim().toLowerCase(),
        idType: payload.idType || "Aadhaar Card",
        idLast4: (payload.idLast4 || "").trim(),
        connectionType: payload.connectionType || "Domestic 14.2 kg",
        packageType: payload.packageType || "Single Cylinder + Regulator",
        address: (payload.address || "").trim(),
        pincode: (payload.pincode || "").trim(),
        status: "Pending",
        assignedConsumerNo: "",
        adminRemarks: "",
        createdAt: now
      };
      db.connections.unshift(conn);
      saveDB(db);
      return conn;
    },

    trackQuery: function (query) {
      var q = (query || "").trim().toUpperCase();
      if (!q) {
        throw new Error("Please enter a Booking ID, Application ID, Consumer Number, or Mobile Number.");
      }
      var db = loadDB();

      var booking = db.bookings.find(function (b) {
        return b.id.toUpperCase() === q;
      });
      if (booking) {
        return { kind: "booking", item: booking };
      }

      var connection = db.connections.find(function (c) {
        return c.id.toUpperCase() === q;
      });
      if (connection) {
        return { kind: "connection", item: connection };
      }

      var matchingBookings = db.bookings.filter(function (b) {
        return b.consumerNo.toUpperCase() === q || b.phone === q;
      });
      if (matchingBookings.length > 0) {
        return { kind: "list", items: matchingBookings };
      }

      return { kind: "none" };
    },

    customerLogin: function (identifier, password) {
      var db = loadDB();
      var idLower = (identifier || "").trim().toLowerCase();
      var idUpper = (identifier || "").trim().toUpperCase();
      var customer = db.customers.find(function (c) {
        return (
          c.email.toLowerCase() === idLower ||
          c.consumerNo.toUpperCase() === idUpper ||
          c.phone === (identifier || "").trim()
        );
      });
      if (!customer || customer.password !== password) {
        throw new Error("Invalid consumer credentials.");
      }
      var safe = stripPassword(customer);
      localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify({ token: "local-cust-" + customer.id, customer: safe }));
      return { token: "local-cust-" + customer.id, customer: safe };
    },

    customerRegister: function (payload) {
      var db = loadDB();
      var email = (payload.email || "").trim().toLowerCase();
      var exists = db.customers.some(function (c) {
        return c.email.toLowerCase() === email || c.phone === (payload.phone || "").trim();
      });
      if (exists) {
        throw new Error("An account with this email or mobile number already exists.");
      }
      var now = new Date().toISOString();
      var customer = {
        id: nextNumber(db.customers, "CUST-", 101),
        consumerNo: nextConsumerNo(db.customers),
        name: (payload.name || "").trim(),
        email: email,
        phone: (payload.phone || "").trim(),
        address: (payload.address || "").trim(),
        pincode: (payload.pincode || "").trim(),
        connectionType: payload.connectionType || "Domestic 14.2 kg",
        password: payload.password,
        createdAt: now
      };
      db.customers.push(customer);
      saveDB(db);

      var safe = stripPassword(customer);
      localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify({ token: "local-cust-" + customer.id, customer: safe }));
      return { token: "local-cust-" + customer.id, customer: safe };
    },

    getCustomerBookings: function (consumerNo) {
      var db = loadDB();
      return db.bookings.filter(function (b) {
        return b.consumerNo.toUpperCase() === (consumerNo || "").toUpperCase();
      });
    },

    cancelCustomerBooking: function (bookingId, consumerNo) {
      var db = loadDB();
      var booking = db.bookings.find(function (b) {
        return b.id === bookingId && b.consumerNo.toUpperCase() === (consumerNo || "").toUpperCase();
      });
      if (!booking) {
        throw new Error("Booking not found.");
      }
      if (booking.status === "Delivered" || booking.status === "Cancelled") {
        throw new Error("Cannot cancel a booking that is already " + booking.status + ".");
      }
      var cyl = db.cylinders.find(function (c) {
        return c.id === booking.cylinderId;
      });
      if (cyl) {
        cyl.stock += booking.quantity;
      }
      booking.status = "Cancelled";
      booking.remarks = "Cancelled by customer.";
      booking.updatedAt = new Date().toISOString();
      saveDB(db);
      return booking;
    },

    adminLogin: function (username, password) {
      var user = (username || "").trim().toLowerCase();
      if ((user === "admin" || user === "admin@metrolpg.in") && password === "admin123") {
        var session = {
          token: "local-admin-token",
          admin: { username: "admin", name: "Agency Administrator" }
        };
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
        return session;
      }
      throw new Error("Invalid admin username or password.");
    },

    getAdminDashboard: function () {
      var db = loadDB();
      var stats = {
        totalBookings: db.bookings.length,
        pendingBookings: db.bookings.filter(function (b) { return b.status === "Pending"; }).length,
        outForDelivery: db.bookings.filter(function (b) { return b.status === "Out for Delivery"; }).length,
        deliveredBookings: db.bookings.filter(function (b) { return b.status === "Delivered"; }).length,
        pendingConnections: db.connections.filter(function (c) { return c.status === "Pending"; }).length,
        totalCustomers: db.customers.length,
        totalStock: db.cylinders.reduce(function (sum, c) { return sum + (c.stock || 0); }, 0),
        revenue: db.bookings
          .filter(function (b) { return b.status !== "Cancelled"; })
          .reduce(function (sum, b) { return sum + (b.totalAmount || 0); }, 0)
      };

      return {
        stats: stats,
        cylinders: db.cylinders,
        bookings: db.bookings,
        connections: db.connections,
        customers: db.customers.map(stripPassword),
        staff: db.staff
      };
    },

    updateBooking: function (bookingId, updates) {
      var db = loadDB();
      var booking = db.bookings.find(function (b) { return b.id === bookingId; });
      if (!booking) {
        throw new Error("Booking not found.");
      }

      var prevStatus = booking.status;
      var nextStatus = updates.status || booking.status;

      if (prevStatus !== "Cancelled" && nextStatus === "Cancelled") {
        var cyl = db.cylinders.find(function (c) { return c.id === booking.cylinderId; });
        if (cyl) cyl.stock += booking.quantity;
      } else if (prevStatus === "Cancelled" && nextStatus !== "Cancelled") {
        var cylRestock = db.cylinders.find(function (c) { return c.id === booking.cylinderId; });
        if (cylRestock && cylRestock.stock >= booking.quantity) {
          cylRestock.stock -= booking.quantity;
        }
      }

      booking.status = nextStatus;
      if (typeof updates.deliveryStaff === "string") booking.deliveryStaff = updates.deliveryStaff;
      if (typeof updates.paymentStatus === "string") booking.paymentStatus = updates.paymentStatus;
      if (typeof updates.remarks === "string") booking.remarks = updates.remarks;
      booking.updatedAt = new Date().toISOString();
      saveDB(db);
      return booking;
    },

    deleteBooking: function (bookingId) {
      var db = loadDB();
      var idx = db.bookings.findIndex(function (b) { return b.id === bookingId; });
      if (idx === -1) throw new Error("Booking not found.");
      var removed = db.bookings[idx];
      if (removed.status !== "Delivered" && removed.status !== "Cancelled") {
        var cyl = db.cylinders.find(function (c) { return c.id === removed.cylinderId; });
        if (cyl) cyl.stock += removed.quantity;
      }
      db.bookings.splice(idx, 1);
      saveDB(db);
    },

    updateCylinder: function (cylinderId, updates) {
      var db = loadDB();
      var cyl = db.cylinders.find(function (c) { return c.id === cylinderId; });
      if (!cyl) throw new Error("Cylinder not found.");
      if (updates.price !== undefined) cyl.price = Math.max(1, Number(updates.price));
      if (updates.stock !== undefined) cyl.stock = Math.max(0, parseInt(updates.stock, 10));
      if (updates.deliveryWindow !== undefined) cyl.deliveryWindow = String(updates.deliveryWindow);
      saveDB(db);
      return cyl;
    },

    reviewConnection: function (connId, action, remarks) {
      var db = loadDB();
      var conn = db.connections.find(function (c) { return c.id === connId; });
      if (!conn) throw new Error("Application not found.");
      if (conn.status !== "Pending") {
        throw new Error("Application has already been reviewed.");
      }

      if (action === "Approved") {
        var consumerNo = nextConsumerNo(db.customers);
        conn.status = "Approved";
        conn.assignedConsumerNo = consumerNo;
        conn.adminRemarks = remarks || "KYC verified and consumer ID issued.";

        var exists = db.customers.some(function (c) {
          return c.email.toLowerCase() === conn.email.toLowerCase();
        });
        if (!exists) {
          db.customers.push({
            id: nextNumber(db.customers, "CUST-", 101),
            consumerNo: consumerNo,
            name: conn.applicantName,
            email: conn.email || consumerNo.toLowerCase() + "@metrolpg.example",
            phone: conn.phone,
            address: conn.address,
            pincode: conn.pincode,
            connectionType: conn.connectionType,
            password: "user123",
            createdAt: new Date().toISOString()
          });
        }
      } else {
        conn.status = "Rejected";
        conn.adminRemarks = remarks || "Documents incomplete. Please re-apply.";
      }

      saveDB(db);
      return conn;
    },

    addCustomer: function (payload) {
      var db = loadDB();
      var customer = {
        id: nextNumber(db.customers, "CUST-", 101),
        consumerNo: nextConsumerNo(db.customers),
        name: (payload.name || "").trim(),
        email: (payload.email || "").trim().toLowerCase(),
        phone: (payload.phone || "").trim(),
        address: (payload.address || "").trim(),
        pincode: (payload.pincode || "").trim(),
        connectionType: payload.connectionType || "Domestic 14.2 kg",
        password: payload.password || "user123",
        createdAt: new Date().toISOString()
      };
      db.customers.push(customer);
      saveDB(db);
      return stripPassword(customer);
    },

    addStaff: function (payload) {
      var db = loadDB();
      var member = {
        id: nextNumber(db.staff, "STF-", 1),
        name: (payload.name || "").trim(),
        phone: (payload.phone || "").trim(),
        zone: (payload.zone || "").trim(),
        active: true
      };
      db.staff.push(member);
      saveDB(db);
      return member;
    },

    toggleStaff: function (staffId) {
      var db = loadDB();
      var member = db.staff.find(function (s) { return s.id === staffId; });
      if (!member) throw new Error("Staff member not found.");
      member.active = !member.active;
      saveDB(db);
      return member;
    }
  };

  global.LPGLocalStore = LocalStore;
})(window);
