import {initApp} from '@app/main';

if (process.env.NODE_ENV === 'development' || process.env.PLAYWRIGHT_TEST === 'true' || !!process.env.CI) {
  function showAndExit(...args) {
    console.error(...args);
    process.exit(1);
  }

  process.on('uncaughtException', showAndExit);
  process.on('unhandledRejection', showAndExit);
}

/**
 * A janela abre o SIGA Plus publicado (https://escola.portal-siga.com/app).
 * Para abrir outro endereço — o servidor de desenvolvimento do SIGA Plus, por exemplo —
 * define-se SIGA_URL: `SIGA_URL=http://localhost:3000/app npm start`.
 */
// noinspection JSIgnoredPromiseFromCall
initApp({
  startUrl: process.env.SIGA_URL,
});
