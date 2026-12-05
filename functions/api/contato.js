function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

function clean(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, max);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function wantsJson(request) {
  const accept = request.headers.get("accept") || "";
  return accept.includes("application/json");
}

function page(title, body, status) {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/assets/css/site.css">
</head>
<body>
  <main class="wrap prose">
    <h1>${escapeHtml(title)}</h1>
    ${body}
    <p><a href="/contato/">Voltar ao contato</a></p>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: status || 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

async function deliver(env, fields) {
  const to = env.CONTACT_TO || "analisenutricional@gmail.com";
  if (env.RESEND_API_KEY && env.CONTACT_FROM) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: "Bearer " + env.RESEND_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM,
        to: [to],
        reply_to: fields.email,
        subject: ("Site: mensagem de " + fields.nome).slice(0, 180),
        text: "Nome: " + fields.nome + "\nE-mail: " + fields.email + "\nTelefone: " + (fields.telefone || "—") + "\n\n" + fields.mensagem,
      }),
    });
    return response.ok;
  }
  if (env.FORMSPREE_ENDPOINT) {
    const response = await fetch(env.FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        nome: fields.nome,
        email: fields.email,
        telefone: fields.telefone,
        mensagem: fields.mensagem,
        _replyto: fields.email,
      }),
    });
    return response.ok;
  }
  return null;
}

export async function onRequestPost(context) {
  let form;
  try {
    form = await context.request.formData();
  } catch (error) {
    const message = "Não foi possível ler o formulário.";
    return wantsJson(context.request) ? json({ ok: false, error: message }, 400) : page("Não enviado", "<p>" + message + "</p>", 400);
  }

  if (clean(form.get("contato_extra"), 200)) {
    const message = "Mensagem enviada. Obrigada pelo contato.";
    return wantsJson(context.request) ? json({ ok: true, message: message }) : page("Mensagem enviada", "<p>" + message + "</p>");
  }

  const fields = {
    nome: clean(form.get("nome"), 200),
    email: clean(form.get("email"), 200),
    telefone: clean(form.get("telefone"), 40),
    mensagem: clean(form.get("mensagem"), 2000),
  };

  if (!fields.nome || !fields.mensagem || !isEmail(fields.email)) {
    const message = "Preencha nome, e-mail válido e mensagem.";
    return wantsJson(context.request) ? json({ ok: false, error: message }, 400) : page("Não enviado", "<p>" + message + "</p>", 400);
  }

  let sent;
  try {
    sent = await deliver(context.env, fields);
  } catch (error) {
    sent = false;
  }

  if (sent === null) {
    const message = "O formulário ainda não está configurado. Escreva para analisenutricional@gmail.com ou use o WhatsApp.";
    return wantsJson(context.request) ? json({ ok: false, error: message }, 503) : page("Formulário indisponível", "<p>" + message + "</p>", 503);
  }
  if (!sent) {
    const message = "Não foi possível enviar agora. Tente o WhatsApp ou o e-mail analisenutricional@gmail.com.";
    return wantsJson(context.request) ? json({ ok: false, error: message }, 502) : page("Falha no envio", "<p>" + message + "</p>", 502);
  }

  const message = "Mensagem enviada. Erika retorna em breve.";
  return wantsJson(context.request) ? json({ ok: true, message: message }) : page("Mensagem enviada", "<p>" + message + "</p>");
}
