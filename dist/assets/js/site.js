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
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    status.textContent = "";
    status.className = "form-status";
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    var button = form.querySelector("button[type=submit]");
    button.disabled = true;
    fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (response) {
        return response.json().then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        if (result.ok && result.data.ok) {
          status.classList.add("is-ok");
          status.textContent = result.data.message || "Mensagem enviada. Obrigada pelo contato.";
          form.reset();
        } else {
          status.classList.add("is-error");
          status.textContent = (result.data && result.data.error) || "Não foi possível enviar. Use o WhatsApp ou o e-mail.";
        }
      })
      .catch(function () {
        status.classList.add("is-error");
        status.textContent = "Sem conexão com o formulário. Ligue, escreva ou chame no WhatsApp.";
      })
      .then(function () {
        button.disabled = false;
      });
  });
})();
