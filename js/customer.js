(function () {
  document.addEventListener("DOMContentLoaded", function () {
    window.LPGUI.renderChrome("customer");

    document.getElementById("fillDemoCustomerBtn").addEventListener("click", function () {
      document.getElementById("custIdentifier").value = "ravi@example.com";
      document.getElementById("custPassword").value = "user123";
    });

    document.getElementById("customerLoginForm").addEventListener("submit", handleLogin);
    document.getElementById("customerRegisterForm").addEventListener("submit", handleRegister);
    document.getElementById("customerLogoutBtn").addEventListener("click", function () {
      window.LPGApi.customerLogout();
      window.LPGUI.showAlert(document.getElementById("customerAlert"), "info", "You have been signed out.");
      renderView();
    });

    renderView();
  });

  async function handleLogin(e) {
    e.preventDefault();
    var alertBox = document.getElementById("customerAlert");
    window.LPGUI.showAlert(alertBox, "", "");
    try {
      await window.LPGApi.customerLogin(
        document.getElementById("custIdentifier").value,
        document.getElementById("custPassword").value
      );
      window.LPGUI.showAlert(alertBox, "success", "Signed in successfully.");
      renderView();
    } catch (err) {
      window.LPGUI.showAlert(alertBox, "error", err.message);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    var alertBox = document.getElementById("customerAlert");
    window.LPGUI.showAlert(alertBox, "", "");
    try {
      var res = await window.LPGApi.customerRegister({
        name: document.getElementById("regName").value,
        phone: document.getElementById("regPhone").value,
        email: document.getElementById("regEmail").value,
        pincode: document.getElementById("regPincode").value,
        connectionType: document.getElementById("regType").value,
        password: document.getElementById("regPassword").value,
        address: document.getElementById("regAddress").value
      });
      window.LPGUI.showAlert(
        alertBox,
        "success",
        "Account created! Your assigned Consumer Number is " + res.customer.consumerNo + "."
      );
      renderView();
    } catch (err) {
      window.LPGUI.showAlert(alertBox, "error", err.message);
    }
  }

  async function renderView() {
    var session = window.LPGApi.getCustomerSession();
    var authSec = document.getElementById("customerAuthSection");
    var dashSec = document.getElementById("customerDashboard");

    if (!session || !session.customer) {
      authSec.classList.remove("hidden");
      dashSec.classList.add("hidden");
      return;
    }

    authSec.classList.add("hidden");
    dashSec.classList.remove("hidden");

    var c = session.customer;
    var ui = window.LPGUI;
    document.getElementById("custWelcomeTitle").textContent = "Welcome, " + c.name;
    document.getElementById("custProfileBody").innerHTML =
      '<div class="grid-2">' +
      "  <div>" +
      "    <p style=\"margin-top:0;\"><strong>Consumer Number:</strong> <span class=\"mono\">" + ui.escapeHtml(c.consumerNo) + "</span></p>" +
      "    <p><strong>Email:</strong> " + ui.escapeHtml(c.email) + "</p>" +
      "    <p><strong>Mobile:</strong> <span class=\"mono\">" + ui.escapeHtml(c.phone) + "</span></p>" +
      "  </div>" +
      "  <div>" +
      "    <p style=\"margin-top:0;\"><strong>Connection Type:</strong> " + ui.escapeHtml(c.connectionType) + "</p>" +
      "    <p><strong>Registered Address:</strong> " + ui.escapeHtml(c.address) + " - " + ui.escapeHtml(c.pincode) + "</p>" +
      "  </div>" +
      "</div>";

    await loadCustomerBookings();
  }

  async function loadCustomerBookings() {
    var tbody = document.getElementById("custBookingsBody");
    var ui = window.LPGUI;
    try {
      var list = await window.LPGApi.getCustomerBookings();
      if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">No refill bookings yet. Click "Book New Refill" above to place an order.</td></tr>';
        return;
      }

      tbody.innerHTML = list
        .map(function (b) {
          var canCancel = b.status === "Pending" || b.status === "Confirmed";
          return (
            "<tr>" +
            '<td class="mono"><strong>' + ui.escapeHtml(b.id) + "</strong></td>" +
            "<td>" + ui.escapeHtml(b.cylinderName) + " x" + b.quantity + "</td>" +
            '<td class="mono">' + ui.formatCurrency(b.totalAmount) + "</td>" +
            "<td>" + ui.escapeHtml(b.paymentMode) + "<br>" + ui.statusBadge(b.paymentStatus) + "</td>" +
            "<td>" + ui.statusBadge(b.status) + "</td>" +
            "<td>" + ui.escapeHtml(ui.formatDate(b.createdAt)) + "</td>" +
            '<td style="white-space:nowrap;">' +
            '  <a href="track.html?q=' + encodeURIComponent(b.id) + '" class="btn btn-sm btn-outline">Track</a> ' +
            (canCancel
              ? '<button type="button" class="btn btn-sm btn-danger cancel-cust-btn" data-id="' + ui.escapeHtml(b.id) + '">Cancel</button>'
              : "") +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".cancel-cust-btn").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          var id = btn.getAttribute("data-id");
          try {
            await window.LPGApi.cancelCustomerBooking(id);
            window.LPGUI.showAlert(document.getElementById("customerAlert"), "success", "Booking " + id + " cancelled and stock restored.");
            loadCustomerBookings();
          } catch (err) {
            window.LPGUI.showAlert(document.getElementById("customerAlert"), "error", err.message);
          }
        });
      });
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="7">Error loading bookings: ' + ui.escapeHtml(err.message) + "</td></tr>";
    }
  }
})();
