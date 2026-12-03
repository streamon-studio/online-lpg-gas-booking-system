(function () {
  var cylinders = [];

  document.addEventListener("DOMContentLoaded", async function () {
    window.LPGUI.renderChrome("book");
    await loadCylinders();
    prefillLoggedInCustomer();

    document.getElementById("cylinderId").addEventListener("change", updateSummary);
    document.getElementById("quantity").addEventListener("change", updateSummary);
    document.getElementById("refillBookingForm").addEventListener("submit", handleSubmit);
    document.getElementById("printReceiptBtn").addEventListener("click", function () {
      window.print();
    });
    document.getElementById("bookAnotherBtn").addEventListener("click", function () {
      document.getElementById("receiptCard").classList.add("hidden");
      document.getElementById("bookingFormWrap").classList.remove("hidden");
      window.LPGUI.showAlert(document.getElementById("bookingAlert"), "", "");
      loadCylinders();
    });
  });

  async function loadCylinders() {
    var select = document.getElementById("cylinderId");
    try {
      cylinders = await window.LPGApi.getCylinders();
      select.innerHTML = cylinders
        .map(function (c) {
          var disabled = c.stock <= 0 ? " disabled" : "";
          return (
            '<option value="' +
            window.LPGUI.escapeHtml(c.id) +
            '"' +
            disabled +
            ">" +
            window.LPGUI.escapeHtml(c.name) +
            " - " +
            window.LPGUI.formatCurrency(c.price) +
            (c.stock <= 0 ? " (Out of Stock)" : "") +
            "</option>"
          );
        })
        .join("");

      var params = new URLSearchParams(window.location.search);
      var preselect = params.get("cylinder");
      if (preselect && cylinders.some(function (c) { return c.id === preselect && c.stock > 0; })) {
        select.value = preselect;
      }
      updateSummary();
    } catch (err) {
      window.LPGUI.showAlert(document.getElementById("bookingAlert"), "error", err.message);
    }
  }

  function prefillLoggedInCustomer() {
    var session = window.LPGApi.getCustomerSession();
    if (!session || !session.customer) return;
    var c = session.customer;
    document.getElementById("consumerNo").value = c.consumerNo || "";
    document.getElementById("customerName").value = c.name || "";
    document.getElementById("phone").value = c.phone || "";
    document.getElementById("address").value = c.address || "";
    document.getElementById("pincode").value = c.pincode || "";

    var tag = document.getElementById("loggedInTag");
    tag.textContent = "Signed in: " + c.consumerNo;
    tag.classList.remove("hidden");
  }

  function updateSummary() {
    var cylId = document.getElementById("cylinderId").value;
    var qty = parseInt(document.getElementById("quantity").value, 10) || 1;
    var cyl = cylinders.find(function (c) { return c.id === cylId; });
    if (!cyl) return;

    document.getElementById("sumCylinder").textContent = cyl.name;
    document.getElementById("sumStock").textContent = cyl.stock + " units";
    document.getElementById("sumRate").textContent = window.LPGUI.formatCurrency(cyl.price);
    document.getElementById("sumQty").textContent = String(qty);
    document.getElementById("sumTotal").textContent = window.LPGUI.formatCurrency(cyl.price * qty);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    var alertBox = document.getElementById("bookingAlert");
    var btn = document.getElementById("submitBookingBtn");
    window.LPGUI.showAlert(alertBox, "", "");

    var payload = {
      consumerNo: document.getElementById("consumerNo").value,
      customerName: document.getElementById("customerName").value,
      phone: document.getElementById("phone").value,
      pincode: document.getElementById("pincode").value,
      cylinderId: document.getElementById("cylinderId").value,
      quantity: document.getElementById("quantity").value,
      deliverySlot: document.getElementById("deliverySlot").value,
      paymentMode: document.getElementById("paymentMode").value,
      address: document.getElementById("address").value
    };

    btn.disabled = true;
    btn.textContent = "Submitting...";
    try {
      var booking = await window.LPGApi.createBooking(payload);
      renderReceipt(booking);
      window.LPGUI.showAlert(alertBox, "success", "Refill booked successfully! Your Booking ID is " + booking.id + ".");
    } catch (err) {
      window.LPGUI.showAlert(alertBox, "error", err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Confirm Refill Booking";
    }
  }

  function renderReceipt(b) {
    var ui = window.LPGUI;
    document.getElementById("bookingFormWrap").classList.add("hidden");
    var card = document.getElementById("receiptCard");
    card.classList.remove("hidden");

    document.getElementById("trackReceiptLink").href = "track.html?q=" + encodeURIComponent(b.id);
    var copyBtn = document.getElementById("copyBookingIdBtn");
    if (copyBtn) {
      copyBtn.onclick = function () {
        ui.copyText(b.id, copyBtn);
      };
    }
    document.getElementById("receiptBody").innerHTML =
      '<div class="grid-2">' +
      "  <div>" +
      '    <p style="margin-top:0;"><strong>Booking Reference:</strong> <span class="mono">' + ui.escapeHtml(b.id) + "</span></p>" +
      "    <p><strong>Consumer No:</strong> <span class=\"mono\">" + ui.escapeHtml(b.consumerNo) + "</span></p>" +
      "    <p><strong>Customer Name:</strong> " + ui.escapeHtml(b.customerName) + "</p>" +
      "    <p><strong>Mobile:</strong> <span class=\"mono\">" + ui.escapeHtml(b.phone) + "</span></p>" +
      "    <p><strong>Delivery Address:</strong> " + ui.escapeHtml(b.address) + " - " + ui.escapeHtml(b.pincode) + "</p>" +
      "  </div>" +
      "  <div>" +
      "    <p style=\"margin-top:0;\"><strong>Booked On:</strong> " + ui.escapeHtml(ui.formatDate(b.createdAt)) + "</p>" +
      "    <p><strong>Cylinder:</strong> " + ui.escapeHtml(b.cylinderName) + " (x" + b.quantity + ")</p>" +
      "    <p><strong>Preferred Slot:</strong> " + ui.escapeHtml(b.deliverySlot) + "</p>" +
      "    <p><strong>Payment Mode:</strong> " + ui.escapeHtml(b.paymentMode) + " (" + ui.statusBadge(b.paymentStatus) + ")</p>" +
      "    <p><strong>Current Status:</strong> " + ui.statusBadge(b.status) + "</p>" +
      "    <p><strong>Total Amount:</strong> <span class=\"mono\" style=\"font-size:17px;font-weight:700;color:#1b365d;\">" + ui.formatCurrency(b.totalAmount) + "</span></p>" +
      "  </div>" +
      "</div>";
  }
})();
