(function () {
  document.addEventListener("DOMContentLoaded", function () {
    window.LPGUI.renderChrome("connection");
    document.getElementById("connectionForm").addEventListener("submit", handleSubmit);
  });

  async function handleSubmit(e) {
    e.preventDefault();
    var alertBox = document.getElementById("connectionAlert");
    var btn = document.getElementById("submitConnBtn");
    window.LPGUI.showAlert(alertBox, "", "");

    var payload = {
      applicantName: document.getElementById("applicantName").value,
      phone: document.getElementById("connPhone").value,
      email: document.getElementById("connEmail").value,
      pincode: document.getElementById("connPincode").value,
      idType: document.getElementById("idType").value,
      idLast4: document.getElementById("idLast4").value,
      connectionType: document.getElementById("connectionType").value,
      packageType: document.getElementById("packageType").value,
      address: document.getElementById("connAddress").value
    };

    btn.disabled = true;
    btn.textContent = "Submitting...";
    try {
      var conn = await window.LPGApi.createConnection(payload);
      renderSlip(conn);
      window.LPGUI.showAlert(
        alertBox,
        "success",
        "Application submitted! Reference ID: " + conn.id + ". Admin can review and approve it in the Admin Panel."
      );
    } catch (err) {
      window.LPGUI.showAlert(alertBox, "error", err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Submit Connection Application";
    }
  }

  function renderSlip(c) {
    var ui = window.LPGUI;
    document.getElementById("connectionFormCard").classList.add("hidden");
    var card = document.getElementById("connReceiptCard");
    card.classList.remove("hidden");
    document.getElementById("connTrackLink").href = "track.html?q=" + encodeURIComponent(c.id);

    document.getElementById("connReceiptBody").innerHTML =
      '<div class="grid-2">' +
      "  <div>" +
      '    <p style="margin-top:0;"><strong>Application ID:</strong> <span class="mono">' + ui.escapeHtml(c.id) + "</span></p>" +
      "    <p><strong>Applicant Name:</strong> " + ui.escapeHtml(c.applicantName) + "</p>" +
      "    <p><strong>Mobile:</strong> <span class=\"mono\">" + ui.escapeHtml(c.phone) + "</span></p>" +
      "    <p><strong>Email:</strong> " + ui.escapeHtml(c.email) + "</p>" +
      "  </div>" +
      "  <div>" +
      "    <p style=\"margin-top:0;\"><strong>Category:</strong> " + ui.escapeHtml(c.connectionType) + "</p>" +
      "    <p><strong>Package:</strong> " + ui.escapeHtml(c.packageType) + "</p>" +
      "    <p><strong>KYC Proof:</strong> " + ui.escapeHtml(c.idType) + " (****" + ui.escapeHtml(c.idLast4) + ")</p>" +
      "    <p><strong>Current Status:</strong> " + ui.statusBadge(c.status) + "</p>" +
      "  </div>" +
      "</div>";
  }
})();
