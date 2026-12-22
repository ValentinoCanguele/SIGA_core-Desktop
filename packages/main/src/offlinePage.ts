const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A página que a janela mostra quando o SIGA Plus não abre (sem internet, servidor em baixo…).
 *
 * Volta a tentar sozinha: quando o sistema diz que a ligação voltou e, de 20 em 20 segundos,
 * quando o servidor responde. Não carrega nada de fora: tudo vem neste documento.
 */
export function offlinePage(startUrl: URL, reason = ''): string {
  const target = JSON.stringify(startUrl.href);
  const html = `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src ${startUrl.origin}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SIGA Plus — sem ligação</title>
<style>
  :root { color-scheme: light dark; --bg: #f8f8fa; --fg: #1d1a33; --muted: #6b6880; --primary: #5b3fd9; --card: #fff; --border: #e6e5ee; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #110f19; --fg: #f6f6f9; --muted: #a29fb3; --primary: #a594f9; --card: #1a1726; --border: #2c2939; }
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body { display: grid; place-items: center; padding: 24px; background: var(--bg); color: var(--fg);
         font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { width: 100%; max-width: 380px; padding: 28px; border: 1px solid var(--border); border-radius: 16px; background: var(--card);
         box-shadow: 0 2px 4px -2px rgb(27 25 48 / .08), 0 6px 14px -4px rgb(27 25 48 / .08); }
  .marca { margin: 0 0 20px; color: var(--fg); font-weight: 700; letter-spacing: -.01em; }
  .marca span { color: var(--primary); }
  h1 { margin: 0 0 6px; font-size: 18px; line-height: 1.3; }
  p { margin: 0; color: var(--muted); }
  button { margin-top: 20px; height: 40px; padding: 0 16px; border: 0; border-radius: 10px; background: var(--primary); color: #fff;
           font: inherit; font-weight: 600; cursor: pointer; }
  button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
  .copias { margin-top: 10px; }
  .detalhe { margin-top: 16px; font-size: 12px; }
</style>
</head>
<body>
<main>
  <p class="marca">SIGA <span>Plus</span></p>
  <h1>Sem ligação ao SIGA Plus</h1>
  <p>Verifique a internet. A app volta a abrir sozinha quando a ligação voltar.</p>
  <p class="copias">Se guarda cópias de segurança neste computador, abra na pasta delas «Consultar sem internet».</p>
  <button id="tentar" type="button">Tentar novamente</button>
  ${reason ? `<p class="detalhe">Detalhe técnico: ${escapeHtml(reason)}</p>` : ''}
</main>
<script>
  const destino = ${target};
  const abrir = () => { location.href = destino; };
  document.getElementById('tentar').addEventListener('click', abrir);
  addEventListener('online', abrir);
  setInterval(() => {
    fetch(new URL('/', destino), {mode: 'no-cors', cache: 'no-store'}).then(abrir, () => {});
  }, 20000);
</script>
</body>
</html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}
