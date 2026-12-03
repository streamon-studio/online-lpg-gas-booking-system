// Unified API client: connects to the Express backend when available,
// and falls back cleanly to browser localStorage when hosted statically on GitHub Pages.
(function (global) {
  var CUSTOM_API_KEY = "metro_lpg_custom_api_url";
  var CUSTOMER_SESSION_KEY = "metro_lpg_customer_session";
  var ADMIN_SESSION_KEY = "metro_lpg_admin_session";

  var resolvedBaseUrl = null;
  var backendLive = false;

  function normalizeBaseUrl(raw) {
    if (!raw) return "";
    var clean = String(raw).trim().replace(/\/+$/, "");
    if (!clean) return "";
    if (!clean.endsWith("/api")) {
      clean = clean + "/api";
    }
    return clean;
  }

  function getConfiguredUrl() {
    var saved = localStorage.getItem(CUSTOM_API_KEY);
    if (saved) return normalizeBaseUrl(saved);
    var cfg = (global.APP_CONFIG && global.APP_CONFIG.API_BASE_URL) || "";
    return normalizeBaseUrl(cfg);
  }

  async function probeHealth(baseUrl) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 1000) : null;
    try {
      var res = await fetch(baseUrl + "/health", {
        method: "GET",
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      return res.ok;
    } catch (err) {
      if (timer) clearTimeout(timer);
      return false;
    }
  }

  async function detectBackend(forceRecheck) {
    if (resolvedBaseUrl !== null && !forceRecheck) {
      return { baseUrl: resolvedBaseUrl, online: backendLive };
    }

    var candidate = getConfiguredUrl();
    if (!candidate && (location.protocol === "http:" || location.protocol === "https:")) {
      if (location.port === "5000") {
        candidate = location.origin + "/api";
      } else if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
        candidate = "http://" + location.hostname + ":5000/api";
      }
    }

    if (candidate) {
      var ok = await probeHealth(candidate);
      if (ok) {
        resolvedBaseUrl = candidate;
        backendLive = true;
        return { baseUrl: resolvedBaseUrl, online: true };
      }
    }

    resolvedBaseUrl = "";
    backendLive = false;
    return { baseUrl: "", online: false };
  }

  async function request(path, options) {
    var status = await detectBackend(false);
    if (!status.online) {
      throw new Error("BACKEND_OFFLINE");
    }

    var opts = Object.assign({ headers: {} }, options || {});
    opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers);

    var res = await fetch(status.baseUrl + path, opts);
    var data = {};
    try {
      data = await res.json();
    } catch (e) {
      data = {};
    }
    if (!res.ok) {
      throw new Error(data.error || "Request failed with status " + res.status);
    }
    return data;
  }

  function getCustomerSession() {
    try {
      var raw = localStorage.getItem(CUSTOMER_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function getAdminSession() {
    try {
      var raw = localStorage.getItem(ADMIN_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function adminAuthHeaders() {
    var session = getAdminSession();
    return session && session.token ? { Authorization: "Bearer " + session.token } : {};
  }

  function customerAuthHeaders() {
    var session = getCustomerSession();
    return session && session.token ? { Authorization: "Bearer " + session.token } : {};
  }

  var Api = {
    detectBackend: detectBackend,

    getModeInfo: async function () {
      var status = await detectBackend(false);
      return {
        online: status.online,
        baseUrl: status.baseUrl,
        savedUrl: localStorage.getItem(CUSTOM_API_KEY) || "",
        configUrl: (global.APP_CONFIG && global.APP_CONFIG.API_BASE_URL) || ""
      };
    },

    setCustomApiUrl: async function (url) {
      var clean = (url || "").trim();
      if (!clean) {
        localStorage.removeItem(CUSTOM_API_KEY);
      } else {
        localStorage.setItem(CUSTOM_API_KEY, clean);
      }
      return detectBackend(true);
    },

    getCylinders: async function () {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/cylinders");
      }
      return global.LPGLocalStore.getCylinders();
    },

    createBooking: async function (payload) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/bookings", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }
      return global.LPGLocalStore.createBooking(payload);
    },

    createConnection: async function (payload) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/connections", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }
      return global.LPGLocalStore.createConnection(payload);
    },

    trackQuery: async function (query) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/track?q=" + encodeURIComponent(query));
      }
      return global.LPGLocalStore.trackQuery(query);
    },

    getCustomerSession: getCustomerSession,

    customerLogout: function () {
      localStorage.removeItem(CUSTOMER_SESSION_KEY);
    },

    customerLogin: async function (identifier, password) {
      var status = await detectBackend(false);
      if (status.online) {
        var res = await request("/auth/customer/login", {
          method: "POST",
          body: JSON.stringify({ identifier: identifier, password: password })
        });
        localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(res));
        return res;
      }
      return global.LPGLocalStore.customerLogin(identifier, password);
    },

    customerRegister: async function (payload) {
      var status = await detectBackend(false);
      if (status.online) {
        var res = await request("/auth/customer/register", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(res));
        return res;
      }
      return global.LPGLocalStore.customerRegister(payload);
    },

    getCustomerBookings: async function () {
      var session = getCustomerSession();
      if (!session || !session.customer) return [];
      var status = await detectBackend(false);
      if (status.online) {
        return request("/customer/bookings", {
          headers: customerAuthHeaders()
        });
      }
      return global.LPGLocalStore.getCustomerBookings(session.customer.consumerNo);
    },

    cancelCustomerBooking: async function (bookingId) {
      var session = getCustomerSession();
      if (!session || !session.customer) throw new Error("Please log in first.");
      var status = await detectBackend(false);
      if (status.online) {
        return request("/customer/bookings/" + encodeURIComponent(bookingId) + "/cancel", {
          method: "POST",
          headers: customerAuthHeaders()
        });
      }
      return global.LPGLocalStore.cancelCustomerBooking(bookingId, session.customer.consumerNo);
    },

    getAdminSession: getAdminSession,

    adminLogout: function () {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    },

    adminLogin: async function (username, password) {
      var status = await detectBackend(false);
      if (status.online) {
        var res = await request("/auth/admin/login", {
          method: "POST",
          body: JSON.stringify({ username: username, password: password })
        });
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(res));
        return res;
      }
      return global.LPGLocalStore.adminLogin(username, password);
    },

    getAdminDashboard: async function () {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/dashboard", { headers: adminAuthHeaders() });
      }
      return global.LPGLocalStore.getAdminDashboard();
    },

    updateBooking: async function (bookingId, updates) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/bookings/" + encodeURIComponent(bookingId), {
          method: "PATCH",
          headers: adminAuthHeaders(),
          body: JSON.stringify(updates)
        });
      }
      return global.LPGLocalStore.updateBooking(bookingId, updates);
    },

    deleteBooking: async function (bookingId) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/bookings/" + encodeURIComponent(bookingId), {
          method: "DELETE",
          headers: adminAuthHeaders()
        });
      }
      return global.LPGLocalStore.deleteBooking(bookingId);
    },

    updateCylinder: async function (cylinderId, updates) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/cylinders/" + encodeURIComponent(cylinderId), {
          method: "PATCH",
          headers: adminAuthHeaders(),
          body: JSON.stringify(updates)
        });
      }
      return global.LPGLocalStore.updateCylinder(cylinderId, updates);
    },

    reviewConnection: async function (connId, action, remarks) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/connections/" + encodeURIComponent(connId), {
          method: "PATCH",
          headers: adminAuthHeaders(),
          body: JSON.stringify({ action: action, remarks: remarks })
        });
      }
      return global.LPGLocalStore.reviewConnection(connId, action, remarks);
    },

    addCustomer: async function (payload) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/customers", {
          method: "POST",
          headers: adminAuthHeaders(),
          body: JSON.stringify(payload)
        });
      }
      return global.LPGLocalStore.addCustomer(payload);
    },

    addStaff: async function (payload) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/staff", {
          method: "POST",
          headers: adminAuthHeaders(),
          body: JSON.stringify(payload)
        });
      }
      return global.LPGLocalStore.addStaff(payload);
    },

    toggleStaff: async function (staffId) {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/staff/" + encodeURIComponent(staffId) + "/toggle", {
          method: "PATCH",
          headers: adminAuthHeaders()
        });
      }
      return global.LPGLocalStore.toggleStaff(staffId);
    },

    resetDemoData: async function () {
      var status = await detectBackend(false);
      if (status.online) {
        return request("/admin/reset", {
          method: "POST",
          headers: adminAuthHeaders()
        });
      }
      return global.LPGLocalStore.reset();
    }
  };

  global.LPGApi = Api;
})(window);
