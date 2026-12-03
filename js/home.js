(function () {
  document.addEventListener("DOMContentLoaded", function () {
    window.LPGUI.renderChrome("home");
    loadTariffs();

    var quickForm = document.getElementById("quickTrackForm");
    if (quickForm) {
      quickForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var val = document.getElementById("quickTrackInput").value.trim();
        if (!val) return;
        window.location.href = "track.html?q=" + encodeURIComponent(val);
      });
    }
  });

  async function loadTariffs() {
    var tbody = document.getElementById("tariffTableBody");
    if (!tbody) return;
    try {
      var cylinders = await window.LPGApi.getCylinders();
      if (!cylinders || cylinders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No cylinder types configured.</td></tr>';
        return;
      }

      tbody.innerHTML = cylinders
        .map(function (c) {
          var stockHtml =
            c.stock > 10
              ? '<span class="badge badge-approved">In Stock (' + c.stock + ")</span>"
              : c.stock > 0
              ? '<span class="badge badge-pending">Low Stock (' + c.stock + ")</span>"
              : '<span class="badge badge-cancelled">Out of Stock</span>';

          var actionHtml =
            c.stock > 0
              ? '<a href="book.html?cylinder=' + encodeURIComponent(c.id) + '" class="btn btn-sm btn-outline">Book Now</a>'
              : '<span style="color:#888;font-size:13px;">Unavailable</span>';

          return (
            "<tr>" +
            "<td><strong>" + window.LPGUI.escapeHtml(c.name) + "</strong><br><span style=\"font-size:12px;color:#526071;\">" + window.LPGUI.escapeHtml(c.description) + "</span></td>" +
            "<td>" + window.LPGUI.escapeHtml(c.category) + "</td>" +
            '<td class="mono"><strong>' + window.LPGUI.formatCurrency(c.price) + "</strong></td>" +
            "<td>" + window.LPGUI.escapeHtml(c.deliveryWindow) + "</td>" +
            "<td>" + stockHtml + "</td>" +
            "<td>" + actionHtml + "</td>" +
            "</tr>"
          );
        })
        .join("");
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="6">Unable to load tariff rates: ' + window.LPGUI.escapeHtml(err.message) + "</td></tr>";
    }
  }
})();
