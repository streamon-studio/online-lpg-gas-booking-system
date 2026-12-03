(function () {
  var dashboardState = null;
  var activeTab = "overview";

  document.addEventListener("DOMContentLoaded", function () {
    window.LPGUI.renderChrome("admin");
    bindStaticEvents();
    checkAuthAndLoad();
  });

  function bindStaticEvents() {
    document.getElementById("fillDemoAdminBtn").addEventListener("click", function () {
      document.getElementById("adminUsername").value = "admin";
      document.getElementById("adminPassword").value = "admin123";
    });

    document.getElementById("adminLoginForm").addEventListener("submit", handleAdminLogin);
    document.getElementById("adminLogoutBtn").addEventListener("click", function () {
      window.LPGApi.adminLogout();
      dashboardState = null;
      checkAuthAndLoad();
    });
    document.getElementById("adminRefreshBtn").addEventListener("click", loadDashboard);

    document.querySelectorAll(".admin-tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });

    document.getElementById("gotoBookingsBtn").addEventListener("click", function () {
      switchTab("bookings");
    });

    document.getElementById("bookingSearchInput").addEventListener("input", renderBookingsTable);
    document.getElementById("bookingStatusFilter").addEventListener("change", renderBookingsTable);

    document.getElementById("adminAddCustomerForm").addEventListener("submit", handleAddCustomer);
    document.getElementById("adminAddStaffForm").addEventListener("submit", handleAddStaff);
    document.getElementById("backendUrlForm").addEventListener("submit", handleSaveBackendUrl);
    document.getElementById("clearBackendUrlBtn").addEventListener("click", handleClearBackendUrl);
    document.getElementById("exportBackupBtn").addEventListener("click", handleExportBackup);
    document.getElementById("resetDemoBtn").addEventListener("click", handleResetDemo);
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".admin-tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
    });
    document.querySelectorAll(".admin-tab-panel").forEach(function (panel) {
      panel.classList.toggle("hidden", panel.id !== "tab-" + tabName);
    });
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    var alertBox = document.getElementById("adminAlert");
    var btn = document.getElementById("adminLoginSubmitBtn");
    window.LPGUI.showAlert(alertBox, "", "");
    btn.disabled = true;
    try {
      await window.LPGApi.adminLogin(
        document.getElementById("adminUsername").value,
        document.getElementById("adminPassword").value
      );
      window.LPGUI.showAlert(alertBox, "success", "Signed in to Admin Panel.");
      await checkAuthAndLoad();
    } catch (err) {
      window.LPGUI.showAlert(alertBox, "error", err.message);
    } finally {
      btn.disabled = false;
    }
  }

  async function checkAuthAndLoad() {
    var session = window.LPGApi.getAdminSession();
    var loginSec = document.getElementById("adminLoginSection");
    var consoleSec = document.getElementById("adminConsoleSection");
    var headerActions = document.getElementById("adminHeaderActions");

    if (!session || !session.token) {
      loginSec.classList.remove("hidden");
      consoleSec.classList.add("hidden");
      headerActions.classList.add("hidden");
      return;
    }

    loginSec.classList.add("hidden");
    consoleSec.classList.remove("hidden");
    headerActions.classList.remove("hidden");
    await loadDashboard();
    await loadSettingsStatus();
  }

  async function loadDashboard() {
    var alertBox = document.getElementById("adminAlert");
    try {
      dashboardState = await window.LPGApi.getAdminDashboard();
      renderOverview();
      renderBookingsTable();
      renderInventoryTable();
      renderConnectionsTable();
      renderPeopleTables();
    } catch (err) {
      if (String(err.message).toLowerCase().indexOf("unauthorized") !== -1) {
        window.LPGApi.adminLogout();
        checkAuthAndLoad();
      }
      window.LPGUI.showAlert(alertBox, "error", err.message);
    }
  }

  function renderOverview() {
    var s = dashboardState.stats;
    var ui = window.LPGUI;
    document.getElementById("pendingBookingCount").textContent = String(s.pendingBookings);
    document.getElementById("pendingConnCount").textContent = String(s.pendingConnections);

    document.getElementById("overviewStats").innerHTML =
      '<div class="stat-card"><div class="stat-label">Total Bookings</div><div class="stat-value mono">' + s.totalBookings + "</div></div>" +
      '<div class="stat-card accent"><div class="stat-label">Pending Refills</div><div class="stat-value mono">' + s.pendingBookings + "</div></div>" +
      '<div class="stat-card"><div class="stat-label">Cylinder Stock</div><div class="stat-value mono">' + s.totalStock + "</div></div>" +
      '<div class="stat-card accent"><div class="stat-label">Order Revenue</div><div class="stat-value mono">' + ui.formatCurrency(s.revenue) + "</div></div>";

    var recent = dashboardState.bookings.slice(0, 6);
    var body = document.getElementById("overviewBookingsBody");
    if (recent.length === 0) {
      body.innerHTML = '<tr><td colspan="6">No bookings recorded yet.</td></tr>';
      return;
    }
    body.innerHTML = recent
      .map(function (b) {
        return (
          "<tr>" +
          '<td class="mono"><strong>' + ui.escapeHtml(b.id) + "</strong></td>" +
          "<td>" + ui.escapeHtml(b.customerName) + '<br><span class="mono" style="font-size:12px;color:#526071;">' + ui.escapeHtml(b.consumerNo) + "</span></td>" +
          "<td>" + ui.escapeHtml(b.cylinderName) + " x" + b.quantity + "</td>" +
          '<td class="mono">' + ui.formatCurrency(b.totalAmount) + "</td>" +
          "<td>" + ui.statusBadge(b.status) + "</td>" +
          "<td>" + ui.escapeHtml(b.deliveryStaff || "-") + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderBookingsTable() {
    if (!dashboardState) return;
    var ui = window.LPGUI;
    var query = (document.getElementById("bookingSearchInput").value || "").trim().toLowerCase();
    var statusFilter = document.getElementById("bookingStatusFilter").value;

    var filtered = dashboardState.bookings.filter(function (b) {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!query) return true;
      return (
        b.id.toLowerCase().indexOf(query) !== -1 ||
        b.customerName.toLowerCase().indexOf(query) !== -1 ||
        b.consumerNo.toLowerCase().indexOf(query) !== -1 ||
        b.phone.indexOf(query) !== -1
      );
    });

    var tbody = document.getElementById("adminBookingsBody");
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">No bookings match your filter.</td></tr>';
      return;
    }

    var staffOptionsBase = dashboardState.staff.filter(function (st) { return st.active; });

    tbody.innerHTML = filtered
      .map(function (b) {
        var statuses = ["Pending", "Confirmed", "Out for Delivery", "Delivered", "Cancelled"];
        var statusOpts = statuses
          .map(function (st) {
            return '<option value="' + st + '"' + (b.status === st ? " selected" : "") + ">" + st + "</option>";
          })
          .join("");

        var payOpts = ["Pending", "Paid"]
          .map(function (ps) {
            return '<option value="' + ps + '"' + (b.paymentStatus === ps ? " selected" : "") + ">" + ps + "</option>";
          })
          .join("");

        var staffOpts =
          '<option value="">Unassigned</option>' +
          staffOptionsBase
            .map(function (st) {
              return (
                '<option value="' +
                ui.escapeHtml(st.name) +
                '"' +
                (b.deliveryStaff === st.name ? " selected" : "") +
                ">" +
                ui.escapeHtml(st.name) +
                "</option>"
              );
            })
            .join("");

        return (
          '<tr data-booking-id="' + ui.escapeHtml(b.id) + '">' +
          "<td>" +
          '  <div class="mono"><strong>' + ui.escapeHtml(b.id) + "</strong></div>" +
          '  <div style="font-size:13px;">' + ui.escapeHtml(b.cylinderName) + " x" + b.quantity + "</div>" +
          '  <div class="mono" style="font-size:13px;font-weight:600;">' + ui.formatCurrency(b.totalAmount) + "</div>" +
          '  <div style="font-size:12px;color:#526071;">' + ui.escapeHtml(ui.formatDate(b.createdAt)) + "</div>" +
          "</td>" +
          "<td>" +
          "  <strong>" + ui.escapeHtml(b.customerName) + "</strong> " +
          '  <span class="mono" style="font-size:12px;">(' + ui.escapeHtml(b.consumerNo) + ")</span><br>" +
          '  <span class="mono" style="font-size:12px;">' + ui.escapeHtml(b.phone) + "</span><br>" +
          '  <span style="font-size:12px;color:#526071;">' + ui.escapeHtml(b.address) + " - " + ui.escapeHtml(b.pincode) + "</span>" +
          "</td>" +
          "<td>" +
          '  <select class="form-control bk-status" style="margin-bottom:6px;padding:5px 8px;font-size:13px;">' + statusOpts + "</select>" +
          '  <select class="form-control bk-pay" style="padding:5px 8px;font-size:13px;">' + payOpts + "</select>" +
          "</td>" +
          "<td>" +
          '  <select class="form-control bk-staff" style="min-width:140px;padding:5px 8px;font-size:13px;">' + staffOpts + "</select>" +
          "</td>" +
          '<td style="white-space:nowrap;">' +
          '  <button type="button" class="btn btn-sm btn-navy save-bk-btn">Save</button> ' +
          '  <button type="button" class="btn btn-sm btn-danger del-bk-btn">Delete</button>' +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    tbody.querySelectorAll(".save-bk-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var row = btn.closest("tr");
        var id = row.getAttribute("data-booking-id");
        var status = row.querySelector(".bk-status").value;
        var paymentStatus = row.querySelector(".bk-pay").value;
        var deliveryStaff = row.querySelector(".bk-staff").value;
        try {
          await window.LPGApi.updateBooking(id, {
            status: status,
            paymentStatus: paymentStatus,
            deliveryStaff: deliveryStaff
          });
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "success", "Updated booking " + id + ".");
          await loadDashboard();
        } catch (err) {
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
        }
      });
    });

    tbody.querySelectorAll(".del-bk-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (btn.getAttribute("data-confirm") !== "yes") {
          btn.setAttribute("data-confirm", "yes");
          btn.textContent = "Confirm?";
          setTimeout(function () {
            if (btn.isConnected) {
              btn.removeAttribute("data-confirm");
              btn.textContent = "Delete";
            }
          }, 3000);
          return;
        }
        var id = btn.closest("tr").getAttribute("data-booking-id");
        try {
          await window.LPGApi.deleteBooking(id);
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "success", "Deleted booking " + id + ".");
          await loadDashboard();
        } catch (err) {
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
        }
      });
    });
  }

  function renderInventoryTable() {
    var ui = window.LPGUI;
    var tbody = document.getElementById("inventoryBody");
    tbody.innerHTML = dashboardState.cylinders
      .map(function (c) {
        return (
          '<tr data-cyl-id="' + ui.escapeHtml(c.id) + '">' +
          "<td><strong>" + ui.escapeHtml(c.name) + '</strong><br><span style="font-size:12px;color:#526071;">' + ui.escapeHtml(c.category) + "</span></td>" +
          '<td><input type="number" class="form-control cyl-price" min="1" value="' + c.price + '" style="width:110px;"></td>' +
          '<td><input type="number" class="form-control cyl-stock" min="0" value="' + c.stock + '" style="width:100px;"></td>' +
          '<td><input type="text" class="form-control cyl-window" value="' + ui.escapeHtml(c.deliveryWindow) + '" style="width:165px;"></td>' +
          '<td><button type="button" class="btn btn-sm btn-primary save-cyl-btn">Update</button></td>' +
          "</tr>"
        );
      })
      .join("");

    tbody.querySelectorAll(".save-cyl-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var row = btn.closest("tr");
        var id = row.getAttribute("data-cyl-id");
        try {
          await window.LPGApi.updateCylinder(id, {
            price: Number(row.querySelector(".cyl-price").value),
            stock: parseInt(row.querySelector(".cyl-stock").value, 10),
            deliveryWindow: row.querySelector(".cyl-window").value
          });
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "success", "Cylinder rate & stock updated.");
          await loadDashboard();
        } catch (err) {
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
        }
      });
    });
  }

  function renderConnectionsTable() {
    var ui = window.LPGUI;
    var tbody = document.getElementById("connectionsBody");
    if (dashboardState.connections.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">No connection applications submitted yet.</td></tr>';
      return;
    }

    tbody.innerHTML = dashboardState.connections
      .map(function (c) {
        var actionCell =
          c.status === "Pending"
            ? '<button type="button" class="btn btn-sm btn-navy approve-conn-btn" data-id="' + ui.escapeHtml(c.id) + '">Approve</button> ' +
              '<button type="button" class="btn btn-sm btn-danger reject-conn-btn" data-id="' + ui.escapeHtml(c.id) + '">Reject</button>'
            : '<span style="font-size:12px;color:#526071;">Reviewed</span>';

        return (
          "<tr>" +
          '<td class="mono"><strong>' + ui.escapeHtml(c.id) + '</strong><br><span style="font-size:12px;color:#526071;">' + ui.escapeHtml(ui.formatDate(c.createdAt)) + "</span></td>" +
          "<td><strong>" + ui.escapeHtml(c.applicantName) + '</strong><br><span class="mono" style="font-size:12px;">' + ui.escapeHtml(c.phone) + '</span><br><span style="font-size:12px;color:#526071;">' + ui.escapeHtml(c.idType) + " ****" + ui.escapeHtml(c.idLast4) + "</span></td>" +
          "<td>" + ui.escapeHtml(c.connectionType) + "<br>" + ui.escapeHtml(c.packageType) + '<br><span style="font-size:12px;color:#526071;">' + ui.escapeHtml(c.address) + " - " + ui.escapeHtml(c.pincode) + "</span></td>" +
          "<td>" + ui.statusBadge(c.status) + (c.assignedConsumerNo ? '<br><span class="mono" style="font-size:12px;font-weight:700;">' + ui.escapeHtml(c.assignedConsumerNo) + "</span>" : "") + "</td>" +
          '<td style="white-space:nowrap;">' + actionCell + "</td>" +
          "</tr>"
        );
      })
      .join("");

    tbody.querySelectorAll(".approve-conn-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var id = btn.getAttribute("data-id");
        try {
          var updated = await window.LPGApi.reviewConnection(id, "Approved", "KYC verified by admin.");
          window.LPGUI.showAlert(
            document.getElementById("adminAlert"),
            "success",
            "Application " + id + " approved. Assigned Consumer Number: " + updated.assignedConsumerNo
          );
          await loadDashboard();
        } catch (err) {
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
        }
      });
    });

    tbody.querySelectorAll(".reject-conn-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var id = btn.getAttribute("data-id");
        try {
          await window.LPGApi.reviewConnection(id, "Rejected", "KYC details incomplete.");
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "success", "Application " + id + " marked Rejected.");
          await loadDashboard();
        } catch (err) {
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
        }
      });
    });
  }

  function renderPeopleTables() {
    var ui = window.LPGUI;
    document.getElementById("customersTableBody").innerHTML = dashboardState.customers
      .map(function (c) {
        return (
          "<tr>" +
          '<td class="mono"><strong>' + ui.escapeHtml(c.consumerNo) + "</strong></td>" +
          "<td>" + ui.escapeHtml(c.name) + "</td>" +
          '<td><span class="mono">' + ui.escapeHtml(c.phone) + "</span><br><span style=\"font-size:12px;color:#526071;\">" + ui.escapeHtml(c.email) + "</span></td>" +
          "<td>" + ui.escapeHtml(c.connectionType) + "</td>" +
          '<td style="font-size:13px;">' + ui.escapeHtml(c.address) + " - " + ui.escapeHtml(c.pincode) + "</td>" +
          "</tr>"
        );
      })
      .join("");

    var staffBody = document.getElementById("staffTableBody");
    staffBody.innerHTML = dashboardState.staff
      .map(function (st) {
        return (
          "<tr>" +
          '<td class="mono">' + ui.escapeHtml(st.id) + "</td>" +
          "<td><strong>" + ui.escapeHtml(st.name) + "</strong></td>" +
          '<td class="mono">' + ui.escapeHtml(st.phone) + "</td>" +
          "<td>" + ui.escapeHtml(st.zone) + "</td>" +
          "<td>" + (st.active ? '<span class="badge badge-approved">Active</span>' : '<span class="badge badge-cancelled">Inactive</span>') + "</td>" +
          '<td><button type="button" class="btn btn-sm btn-outline toggle-staff-btn" data-id="' + ui.escapeHtml(st.id) + '">' + (st.active ? "Deactivate" : "Activate") + "</button></td>" +
          "</tr>"
        );
      })
      .join("");

    staffBody.querySelectorAll(".toggle-staff-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        try {
          await window.LPGApi.toggleStaff(btn.getAttribute("data-id"));
          await loadDashboard();
        } catch (err) {
          window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
        }
      });
    });
  }

  async function handleAddCustomer(e) {
    e.preventDefault();
    try {
      var created = await window.LPGApi.addCustomer({
        name: document.getElementById("newCustName").value,
        phone: document.getElementById("newCustPhone").value,
        email: document.getElementById("newCustEmail").value,
        pincode: document.getElementById("newCustPin").value,
        address: document.getElementById("newCustAddr").value
      });
      e.target.reset();
      window.LPGUI.showAlert(
        document.getElementById("adminAlert"),
        "success",
        "Consumer created with Consumer No: " + created.consumerNo + " (default password: user123)."
      );
      await loadDashboard();
    } catch (err) {
      window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
    }
  }

  async function handleAddStaff(e) {
    e.preventDefault();
    try {
      await window.LPGApi.addStaff({
        name: document.getElementById("newStaffName").value,
        phone: document.getElementById("newStaffPhone").value,
        zone: document.getElementById("newStaffZone").value
      });
      e.target.reset();
      window.LPGUI.showAlert(document.getElementById("adminAlert"), "success", "Delivery staff member added.");
      await loadDashboard();
    } catch (err) {
      window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
    }
  }

  async function loadSettingsStatus() {
    var info = await window.LPGApi.getModeInfo();
    document.getElementById("customBackendUrl").value = info.savedUrl || info.configUrl || "";
    var summary = document.getElementById("backendStatusSummary");
    if (info.online) {
      summary.className = "alert alert-success";
      summary.textContent = "Connected to live backend server: " + info.baseUrl;
    } else {
      summary.className = "alert alert-warn";
      summary.textContent =
        "Running in static Browser Storage Mode (ideal for standalone GitHub Pages hosting). Enter your deployed Express API URL below whenever your backend server is online.";
    }
  }

  async function handleSaveBackendUrl(e) {
    e.preventDefault();
    var url = document.getElementById("customBackendUrl").value;
    var status = await window.LPGApi.setCustomApiUrl(url);
    await loadSettingsStatus();
    window.LPGUI.renderChrome("admin");
    if (status.online) {
      var sess = window.LPGApi.getAdminSession();
      if (sess && sess.token === "local-admin-token") {
        window.LPGApi.adminLogout();
        await checkAuthAndLoad();
        window.LPGUI.showAlert(
          document.getElementById("adminAlert"),
          "info",
          "Connected to live backend (" + status.baseUrl + "). Please sign in again to authenticate with the server."
        );
        return;
      }
      window.LPGUI.showAlert(
        document.getElementById("adminAlert"),
        "success",
        "Connected to live backend (" + status.baseUrl + ")."
      );
      await loadDashboard();
    } else {
      window.LPGUI.showAlert(
        document.getElementById("adminAlert"),
        "error",
        "Could not reach /api/health at that URL. Falling back to Browser Storage Mode."
      );
    }
  }

  async function handleClearBackendUrl() {
    await window.LPGApi.setCustomApiUrl("");
    await loadSettingsStatus();
    window.LPGUI.renderChrome("admin");
    await loadDashboard();
    window.LPGUI.showAlert(document.getElementById("adminAlert"), "info", "Switched to Browser Storage Mode.");
  }

  function handleExportBackup() {
    var data = dashboardState || window.LPGLocalStore.exportData();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "metro-lpg-backup.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleResetDemo(e) {
    var btn = e.currentTarget;
    if (btn.getAttribute("data-confirm") !== "yes") {
      btn.setAttribute("data-confirm", "yes");
      btn.textContent = "Click Again to Confirm Reset";
      setTimeout(function () {
        if (btn.isConnected) {
          btn.removeAttribute("data-confirm");
          btn.textContent = "Reset Demo Data";
        }
      }, 3500);
      return;
    }
    btn.removeAttribute("data-confirm");
    btn.textContent = "Reset Demo Data";
    try {
      await window.LPGApi.resetDemoData();
      window.LPGUI.showAlert(document.getElementById("adminAlert"), "success", "Demo data restored to defaults.");
      await loadDashboard();
    } catch (err) {
      window.LPGUI.showAlert(document.getElementById("adminAlert"), "error", err.message);
    }
  }
})();
