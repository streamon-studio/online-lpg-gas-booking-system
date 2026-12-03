(function () {
  var BOOKING_STAGES = ["Pending", "Confirmed", "Out for Delivery", "Delivered"];

  document.addEventListener("DOMContentLoaded", function () {
    window.LPGUI.renderChrome("track");

    document.getElementById("trackForm").addEventListener("submit", function (e) {
      e.preventDefault();
      runLookup(document.getElementById("trackQuery").value);
    });

    document.querySelectorAll(".sample-q").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var q = btn.getAttribute("data-q");
        document.getElementById("trackQuery").value = q;
        runLookup(q);
      });
    });

    var params = new URLSearchParams(window.location.search);
    var initial = params.get("q");
    if (initial) {
      document.getElementById("trackQuery").value = initial;
      runLookup(initial);
    }
  });

  async function runLookup(query) {
    var alertBox = document.getElementById("trackAlert");
    var resultBox = document.getElementById("trackResult");
    window.LPGUI.showAlert(alertBox, "", "");
    resultBox.innerHTML = "";

    try {
      var res = await window.LPGApi.trackQuery(query);
      if (res.kind === "booking") {
        renderBookingDetail(res.item);
      } else if (res.kind === "connection") {
        renderConnectionDetail(res.item);
      } else if (res.kind === "list") {
        renderBookingList(res.items);
      } else {
        window.LPGUI.showAlert(alertBox, "error", "No booking or connection application matched \"" + query + "\".");
      }
    } catch (err) {
      window.LPGUI.showAlert(alertBox, "error", err.message);
    }
  }

  function renderTimeline(status) {
    if (status === "Cancelled") {
      return '<div class="alert alert-error">This booking was cancelled.</div>';
    }
    var idx = BOOKING_STAGES.indexOf(status);
    return (
      '<div class="timeline">' +
      BOOKING_STAGES.map(function (stage, i) {
        var cls = "timeline-step";
        if (i < idx || (idx === 3 && i === 3)) cls += " done";
        else if (i === idx) cls += " current";
        return '<div class="' + cls + '">' + (i + 1) + ". " + window.LPGUI.escapeHtml(stage) + "</div>";
      }).join("") +
      "</div>"
    );
  }

  function renderBookingDetail(b) {
    var ui = window.LPGUI;
    var box = document.getElementById("trackResult");
    box.innerHTML =
      '<div class="card">' +
      '  <div class="card-header">' +
      '    <h2>Refill Booking: <span class="mono">' + ui.escapeHtml(b.id) + "</span></h2>" +
      '    <div class="no-print" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
      ui.statusBadge(b.status) +
      '      <button type="button" class="btn btn-sm btn-outline" id="trackCopyIdBtn">Copy ID</button>' +
      '      <button type="button" class="btn btn-sm btn-navy" onclick="window.print()">Print Receipt</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="card-body">' +
      renderTimeline(b.status) +
      '    <div class="grid-2">' +
      "      <div>" +
      "        <p><strong>Consumer Number:</strong> <span class=\"mono\">" + ui.escapeHtml(b.consumerNo) + "</span></p>" +
      "        <p><strong>Customer Name:</strong> " + ui.escapeHtml(b.customerName) + "</p>" +
      "        <p><strong>Mobile:</strong> <span class=\"mono\">" + ui.escapeHtml(b.phone) + "</span></p>" +
      "        <p><strong>Delivery Address:</strong> " + ui.escapeHtml(b.address) + " - " + ui.escapeHtml(b.pincode) + "</p>" +
      "      </div>" +
      "      <div>" +
      "        <p><strong>Cylinder:</strong> " + ui.escapeHtml(b.cylinderName) + " (Qty: " + b.quantity + ")</p>" +
      "        <p><strong>Amount:</strong> <span class=\"mono\"><strong>" + ui.formatCurrency(b.totalAmount) + "</strong></span> (" + ui.escapeHtml(b.paymentMode) + " &middot; " + ui.statusBadge(b.paymentStatus) + ")</p>" +
      "        <p><strong>Delivery Staff:</strong> " + ui.escapeHtml(b.deliveryStaff || "Not assigned yet") + "</p>" +
      "        <p><strong>Last Updated:</strong> " + ui.escapeHtml(ui.formatDate(b.updatedAt)) + "</p>" +
      "        <p><strong>Agency Remarks:</strong> " + ui.escapeHtml(b.remarks || "-") + "</p>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    var copyBtn = document.getElementById("trackCopyIdBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        ui.copyText(b.id, copyBtn);
      });
    }
  }

  function renderConnectionDetail(c) {
    var ui = window.LPGUI;
    var box = document.getElementById("trackResult");
    box.innerHTML =
      '<div class="card">' +
      '  <div class="card-header">' +
      '    <h2>New Connection Application: <span class="mono">' + ui.escapeHtml(c.id) + "</span></h2>" +
      ui.statusBadge(c.status) +
      "  </div>" +
      '  <div class="card-body">' +
      '    <div class="grid-2">' +
      "      <div>" +
      "        <p><strong>Applicant Name:</strong> " + ui.escapeHtml(c.applicantName) + "</p>" +
      "        <p><strong>Mobile:</strong> <span class=\"mono\">" + ui.escapeHtml(c.phone) + "</span></p>" +
      "        <p><strong>Address:</strong> " + ui.escapeHtml(c.address) + " - " + ui.escapeHtml(c.pincode) + "</p>" +
      "      </div>" +
      "      <div>" +
      "        <p><strong>Connection Type:</strong> " + ui.escapeHtml(c.connectionType) + "</p>" +
      "        <p><strong>Package:</strong> " + ui.escapeHtml(c.packageType) + "</p>" +
      "        <p><strong>Assigned Consumer No:</strong> <span class=\"mono\">" + ui.escapeHtml(c.assignedConsumerNo || "Pending approval") + "</span></p>" +
      "        <p><strong>Remarks:</strong> " + ui.escapeHtml(c.adminRemarks || "Under verification by agency office.") + "</p>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>";
  }

  function renderBookingList(items) {
    var ui = window.LPGUI;
    var box = document.getElementById("trackResult");
    var rows = items
      .map(function (b) {
        return (
          "<tr>" +
          '<td class="mono"><strong>' + ui.escapeHtml(b.id) + "</strong></td>" +
          "<td>" + ui.escapeHtml(b.cylinderName) + " x" + b.quantity + "</td>" +
          '<td class="mono">' + ui.formatCurrency(b.totalAmount) + "</td>" +
          "<td>" + ui.statusBadge(b.status) + "</td>" +
          "<td>" + ui.escapeHtml(ui.formatDate(b.createdAt)) + "</td>" +
          '<td><a href="track.html?q=' + encodeURIComponent(b.id) + '" class="btn btn-sm btn-outline">View Details</a></td>' +
          "</tr>"
        );
      })
      .join("");

    box.innerHTML =
      '<div class="card">' +
      '  <div class="card-header"><h2>Matching Bookings (' + items.length + ")</h2></div>" +
      '  <div class="card-body" style="padding:0;">' +
      '    <div class="table-wrap"><table class="data-table">' +
      "      <thead><tr><th scope=\"col\">Booking ID</th><th scope=\"col\">Cylinder</th><th scope=\"col\">Amount</th><th scope=\"col\">Status</th><th scope=\"col\">Date</th><th scope=\"col\">Action</th></tr></thead>" +
      "      <tbody>" + rows + "</tbody>" +
      "    </table></div>" +
      "  </div>" +
      "</div>";
  }
})();
