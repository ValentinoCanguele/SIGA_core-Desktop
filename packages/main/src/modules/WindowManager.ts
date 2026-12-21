import type {AppModule} from '../AppModule.js';
import type {ModuleContext} from '../ModuleContext.js';
import {BrowserWindow, nativeTheme} from 'electron';
import {offlinePage} from '../offlinePage.js';
import {loadWindowState, MIN_HEIGHT, MIN_WIDTH, trackWindowState} from '../windowState.js';

/** -3 (ERR_ABORTED): o carregamento foi trocado por outro, não falhou. */
const ERR_ABORTED = -3;

/** Quanto se espera pela primeira pintura antes de mostrar a janela na mesma (internet lenta). */
const SHOW_TIMEOUT_MS = 2500;

class WindowManager implements AppModule {
  readonly #startUrl: URL;
  readonly #openDevTools: boolean;

  constructor({startUrl, openDevTools = false}: {startUrl: URL, openDevTools?: boolean}) {
    this.#startUrl = startUrl;
    this.#openDevTools = openDevTools;
  }

  async enable({app}: ModuleContext): Promise<void> {
    await app.whenReady();
    await this.restoreOrCreateWindow(true);
    app.on('second-instance', () => this.restoreOrCreateWindow(true));
    app.on('activate', () => this.restoreOrCreateWindow(true));
  }

  async createWindow(): Promise<BrowserWindow> {
    const state = loadWindowState();
    const browserWindow = new BrowserWindow({
      ...state.bounds,
      minWidth: MIN_WIDTH,
      minHeight: MIN_HEIGHT,
      show: false, // Mostra-se na primeira pintura (ou ao fim de SHOW_TIMEOUT_MS), sem piscar em branco.
      title: 'SIGA Plus',
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#110f19' : '#f8f8fa',
      autoHideMenuBar: true, // Windows e Linux: o menu aparece com Alt.
      webPreferences: {
        // O conteúdo vem da internet: sem Node, isolado e na sandbox do Chromium.
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webviewTag: false,
        spellcheck: true,
      },
    });

    if (state.maximized) {
      browserWindow.maximize();
    }
    trackWindowState(browserWindow);

    const {webContents} = browserWindow;
    webContents.on('did-fail-load', (_event, errorCode, errorDescription, _url, isMainFrame) => {
      if (!isMainFrame || errorCode === ERR_ABORTED) {
        return;
      }
      void browserWindow.loadURL(offlinePage(this.#startUrl, errorDescription)).catch(() => {});
    });

    // Se a página rebentar, volta a abri-la, mas não em ciclo (no máximo uma vez a cada 10 s).
    let lastRecovery = 0;
    webContents.on('render-process-gone', (_event, {reason}) => {
      if (reason === 'clean-exit' || Date.now() - lastRecovery < 10_000) {
        return;
      }
      lastRecovery = Date.now();
      webContents.reload();
    });

    const firstPaint = new Promise<void>((resolve) => {
      browserWindow.once('ready-to-show', () => resolve());
      setTimeout(resolve, SHOW_TIMEOUT_MS);
    });

    // Sem ligação, loadURL falha e o did-fail-load acima já pôs a página «Sem ligação».
    browserWindow.loadURL(this.#startUrl.href).catch(() => {});

    await firstPaint;
    return browserWindow;
  }

  async restoreOrCreateWindow(show = false) {
    let window = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());

    if (window === undefined) {
      window = await this.createWindow();
    }

    if (!show) {
      return window;
    }

    if (window.isMinimized()) {
      window.restore();
    }

    window.show();

    if (this.#openDevTools) {
      window.webContents.openDevTools();
    }

    window.focus();

    return window;
  }
}

export function createWindowManagerModule(...args: ConstructorParameters<typeof WindowManager>) {
  return new WindowManager(...args);
}
