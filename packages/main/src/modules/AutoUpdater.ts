import type {AppModule} from '../AppModule.js';
import {app} from 'electron';
import electronUpdater, {type AppUpdater, type Logger} from 'electron-updater';

type DownloadNotification = Parameters<AppUpdater['checkForUpdatesAndNotify']>[0];

export class AutoUpdater implements AppModule {

  readonly #logger: Logger | null;
  readonly #notification: DownloadNotification;

  constructor(
    {
      logger = null,
      downloadNotification = undefined,
    }:
      {
        logger?: Logger | null | undefined,
        downloadNotification?: DownloadNotification
      } = {},
  ) {
    this.#logger = logger;
    this.#notification = downloadNotification;
  }

  async enable(): Promise<void> {
    await this.runAutoUpdater();
  }

  getAutoUpdater(): AppUpdater {
    // Using destructuring to access autoUpdater due to the CommonJS module of 'electron-updater'.
    // It is a workaround for ESM compatibility issues, see https://github.com/electron-userland/electron-builder/issues/7976.
    const {autoUpdater} = electronUpdater;
    return autoUpdater;
  }

  /**
   * Procura uma versão nova nas publicações do GitHub e instala-a ao fechar a app.
   * Uma falha (sem internet, sem publicações) nunca impede a app de abrir: fica só no registo.
   */
  async runAutoUpdater() {
    if (!app.isPackaged || process.env.PLAYWRIGHT_TEST === 'true') {
      return null;
    }

    const updater = this.getAutoUpdater();
    try {
      updater.logger = this.#logger || null;
      updater.fullChangelog = true;
      return await updater.checkForUpdatesAndNotify(this.#notification);
    } catch (error) {
      console.warn('Actualização automática:', error instanceof Error ? error.message : error);
      return null;
    }
  }
}


export function autoUpdater(...args: ConstructorParameters<typeof AutoUpdater>) {
  return new AutoUpdater(...args);
}
