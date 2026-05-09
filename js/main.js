(function () {
  var toggle = document.getElementById("menu-toggle");
  var menu = document.getElementById("mobile-menu");
  if (!toggle || !menu) return;

  toggle.addEventListener("click", function () {
    menu.classList.toggle("is-open");
    var expanded = menu.classList.contains("is-open");
    toggle.setAttribute("aria-expanded", expanded);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
})();

(function () {
  var cfg = typeof window !== "undefined" ? window.KitchenServSupabaseConfig : null;
  var raw = cfg && cfg.whatsappPhoneDigits ? String(cfg.whatsappPhoneDigits) : "";
  var digits = raw.replace(/\D/g, "");
  var nodes = document.querySelectorAll("[data-kitchenserv-whatsapp]");
  for (var i = 0; i < nodes.length; i++) {
    (function (el) {
      el.addEventListener("click", function (e) {
        if (el.tagName === "A") e.preventDefault();
        if (!digits || digits.length < 10) {
          window.alert(
            "El número de WhatsApp aún no está configurado en js/supabase-config.js (whatsappPhoneDigits)."
          );
          return;
        }
        var msg = encodeURIComponent("Hola, necesito soporte técnico KitchenServ.");
        window.open("https://wa.me/" + digits + "?text=" + msg, "_blank", "noopener,noreferrer");
      });
    })(nodes[i]);
  }
})();
