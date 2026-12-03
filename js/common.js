// Shared UI helpers for navigation, formatting, and alerts.
(function (global) {
  function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(amount) {
    var n = Number(amount) || 0;
    return "Rs. " + n.toLocaleString("en-IN");
  }

  function formatDate(iso) {
    if (!iso) return "-";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }) + " " + d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function statusBadge(status) {
    var s = String(status || "Pending");
    var cls = "badge-pending";
    if (s === "Confirmed") cls = "badge-confirmed";
    else if (s === "Out for Delivery") cls = "badge-out";
    else if (s === "Delivered" || s === "Approved" || s === "Paid") cls = "badge-delivered";
    else if (s === "Cancelled" || s === "Rejected") cls = "badge-cancelled";
    return '<span class="badge ' + cls + '">' + escapeHtml(s) + "</span>";
  }

  function showAlert(container, type, message) {
    if (!container) return;
    if (!message) {
      container.innerHTML = "";
      return;
    }
    var cls = type === "error" ? "alert-error" : type === "success" ? "alert-success" : "alert-info";
    container.innerHTML = '<div class="alert ' + cls + '">' + escapeHtml(message) + "</div>";
  }

  function renderChrome(activePage) {
    var cfg = global.APP_CONFIG || {};
    var headerHost = document.getElementById("siteHeader");
    var footerHost = document.getElementById("siteFooter");

    var navItems = [
      { key: "home", href: "index.html", label: "Home" },
      { key: "book", href: "book.html", label: "Book Refill" },
      { key: "connection", href: "connection.html", label: "New Connection" },
      { key: "track", href: "track.html", label: "Track Status" },
      { key: "customer", href: "customer.html", label: "Customer Portal" },
      { key: "admin", href: "admin.html", label: "Admin Login", cls: "nav-admin" }
    ];

    if (headerHost) {
      var linksHtml = navItems
        .map(function (item) {
          var classes = [];
          if (item.cls) classes.push(item.cls);
          if (item.key === activePage) classes.push("active");
          var ariaCurrent = item.key === activePage ? ' aria-current="page"' : "";
          return (
            '<a href="' + item.href + '" class="' + classes.join(" ") + '"' + ariaCurrent + ">" +
            escapeHtml(item.label) +
            "</a>"
          );
        })
        .join("");

      headerHost.innerHTML =
        '<div class="top-strip">' +
        '  <div class="container top-strip-inner">' +
        '    <div class="top-strip-left">' +
        '      <span class="helpline-pill">Emergency Leak Helpline: ' + escapeHtml(cfg.HELPLINE || "1906") + "</span>" +
        '      <span>Office Hours: Mon - Sat, 8:00 AM - 8:00 PM</span>' +
        "    </div>" +
        '    <div class="mode-indicator" id="backendModeBadge">' +
        '      <span class="mode-dot"></span><span>Checking server...</span>' +
        "    </div>" +
        "  </div>" +
        "</div>" +
        '<header class="site-header">' +
        '  <div class="container header-inner">' +
        '    <a href="index.html" class="brand-link">' +
        '      <span class="brand-mark" aria-hidden="true">' +
        '        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '          <path d="M12 2c2 3.5 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2.5-5.5C9.5 9 11 9.5 11 9.5S10.5 5.5 12 2z"></path>' +
        "        </svg>" +
        "      </span>" +
        "      <span>" +
        '        <span class="brand-title">' + escapeHtml(cfg.AGENCY_NAME || "Metro LPG Agency") + "</span>" +
        '        <span class="brand-sub">' + escapeHtml(cfg.AGENCY_SUBTITLE || "Online Gas Booking Portal") + "</span>" +
        "      </span>" +
        "    </a>" +
        '    <button type="button" class="nav-toggle" id="navToggleBtn" aria-label="Toggle Menu" aria-expanded="false" aria-controls="mainNav">Menu</button>' +
        '    <nav class="site-nav" id="mainNav" aria-label="Primary Navigation">' + linksHtml + "</nav>" +
        "  </div>" +
        "</header>";

      var toggleBtn = document.getElementById("navToggleBtn");
      var mainNav = document.getElementById("mainNav");
      if (toggleBtn && mainNav) {
        toggleBtn.addEventListener("click", function () {
          var isOpen = mainNav.classList.toggle("open");
          toggleBtn.setAttribute("aria-expanded", String(isOpen));
        });
      }
    }

    if (footerHost) {
      footerHost.innerHTML =
        '<footer class="site-footer">' +
        '  <div class="container">' +
        '    <div class="footer-grid">' +
        "      <div>" +
        "        <h4>" + escapeHtml(cfg.AGENCY_NAME || "Metro LPG Agency") + "</h4>" +
        "        <p>" + escapeHtml(cfg.OFFICE_ADDRESS || "") + "</p>" +
        '        <p style="margin-top:6px;">Phone: ' + escapeHtml(cfg.OFFICE_PHONE || "") + " | Email: " + escapeHtml(cfg.OFFICE_EMAIL || "") + "</p>" +
        "      </div>" +
        "      <div>" +
        "        <h4>Quick Services</h4>" +
        "        <ul>" +
        '          <li><a href="book.html">Book Cylinder Refill</a></li>' +
        '          <li><a href="connection.html">Apply for New Connection</a></li>' +
        '          <li><a href="track.html">Track Booking Status</a></li>' +
        "        </ul>" +
        "      </div>" +
        "      <div>" +
        "        <h4>Account &amp; Portal</h4>" +
        "        <ul>" +
        '          <li><a href="customer.html">Customer Login / History</a></li>' +
        '          <li><a href="admin.html">Agency Admin Panel</a></li>' +
        '          <li>Emergency Gas Leak: <strong>' + escapeHtml(cfg.HELPLINE || "1906") + "</strong></li>" +
        "        </ul>" +
        "      </div>" +
        "    </div>" +
        '    <div class="footer-bottom">' +
        "      <span>&copy; " + new Date().getFullYear() + " " + escapeHtml(cfg.AGENCY_NAME || "Metro LPG Agency") + ". Online LPG Gas Booking System.</span>" +
        "      <span>Static Frontend (GitHub Pages) + REST Backend Ready</span>" +
        "    </div>" +
        "  </div>" +
        "</footer>";
    }

    if (global.LPGApi) {
      global.LPGApi.getModeInfo().then(function (info) {
        var badge = document.getElementById("backendModeBadge");
        if (!badge) return;
        if (info.online) {
          badge.innerHTML = '<span class="mode-dot online"></span><span>Backend Connected</span>';
          badge.title = "Connected to API: " + info.baseUrl;
        } else {
          badge.innerHTML = '<span class="mode-dot"></span><span>Browser Storage Mode</span>';
          badge.title = "Running offline/static using browser storage. Configure backend URL in Admin Panel.";
        }
      });
    }
  }

  function copyText(text, btn) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(text).then(function () {
      if (!btn) return;
      var orig = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(function () {
        if (btn.isConnected) btn.textContent = orig;
      }, 1800);
    });
  }

  global.LPGUI = {
    escapeHtml: escapeHtml,
    formatCurrency: formatCurrency,
    formatDate: formatDate,
    statusBadge: statusBadge,
    showAlert: showAlert,
    copyText: copyText,
    renderChrome: renderChrome
  };
})(window);
