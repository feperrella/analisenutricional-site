(function () {
  var details = document.querySelector(".nav-details");
  if (details) {
    details.addEventListener("click", function (event) {
      if (event.target.closest("#site-nav a") && window.matchMedia("(max-width: 899px)").matches) {
        details.removeAttribute("open");
      }
    });
  }

  var dialog = document.querySelector("#lightbox");
  if (dialog) {
    var image = dialog.querySelector("img");
    var caption = dialog.querySelector("figcaption");
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-lightbox]");
      if (!link) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.getAttribute("data-alt") || "";
      caption.textContent = link.getAttribute("data-caption") || "";
      if (typeof dialog.showModal === "function") dialog.showModal();
      else window.location.href = link.href;
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
  }

  var form = document.querySelector("#contato-form");
  if (!form) return;
  var status = document.querySelector("#form-status");
  var fallback = document.querySelector("#form-fallback");

  function showFallback() {
    status.className = "form-status is-error";
    status.replaceChildren();
    if (fallback && fallback.content) status.appendChild(fallback.content.cloneNode(true));
    else status.textContent = "Não foi possível enviar agora. Use o WhatsApp ou o e-mail.";
  }

  form.addEventListener("submit", function (event) {
    status.textContent = "";
    status.className = "form-status";
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
      return;
    }
    var trap = form.querySelector("[name=_gotcha]");
    if (trap && trap.value) {
      event.preventDefault();
      status.className = "form-status is-ok";
      status.textContent = "Mensagem enviada. Obrigada pelo contato.";
      form.reset();
      return;
    }
    var endpoint = (form.getAttribute("data-formspree") || "").trim();
    var ready = endpoint.indexOf("https://formspree.io/") === 0 && endpoint.indexOf("xxxxxxxx") === -1;
    if (!ready) {
      event.preventDefault();
      showFallback();
      return;
    }
    if (!window.fetch) return;
    event.preventDefault();
    var button = form.querySelector("button[type=submit]");
    button.disabled = true;
    fetch(endpoint, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (response) {
        if (!response.ok) throw new Error("form");
        status.className = "form-status is-ok";
        status.textContent = "Mensagem enviada. Obrigada pelo contato.";
        form.reset();
      })
      .catch(showFallback)
      .then(function () {
        button.disabled = false;
      });
  });
})();
