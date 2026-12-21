import type {AppInitConfig} from './AppInitConfig.js';
import {createModuleRunner} from './ModuleRunner.js';
import {resolveStartUrl} from './startUrl.js';
import {disallowMultipleAppInstance} from './modules/SingleInstanceApp.js';
import {createWindowManagerModule} from './modules/WindowManager.js';
import {terminateAppOnLastWindowClose} from './modules/ApplicationTerminatorOnLastWindowClose.js';
import {autoUpdater} from './modules/AutoUpdater.js';
import {allowInternalOrigins} from './modules/BlockNotAllowdOrigins.js';
import {allowExternalUrls} from './modules/ExternalUrls.js';
import {restrictPermissions} from './modules/Permissions.js';
import {applicationMenu} from './modules/ApplicationMenu.js';

/**
 * O SIGA Plus no computador: uma janela que abre a versão publicada do SIGA Plus
 * (a mesma do navegador, sempre actualizada), com as regras de segurança de uma app.
 */
export async function initApp(initConfig: AppInitConfig) {
  const startUrl = resolveStartUrl(initConfig.startUrl);
  const siga = new Set([startUrl.origin]);

  const moduleRunner = createModuleRunner()
    .init(disallowMultipleAppInstance())

    // Segurança: só navega no SIGA Plus; o resto abre no navegador; poucas permissões.
    .init(allowInternalOrigins(siga))
    .init(allowExternalUrls())
    .init(restrictPermissions(siga))

    .init(applicationMenu({startUrl, devTools: import.meta.env.DEV}))
    .init(createWindowManagerModule({startUrl, openDevTools: import.meta.env.DEV}))
    .init(terminateAppOnLastWindowClose())
    .init(autoUpdater({
      downloadNotification: {
        title: 'Nova versão do {appName}',
        body: 'A versão {version} já foi descarregada e instala-se quando fechar a app.',
      },
    }));

  await moduleRunner;
}
