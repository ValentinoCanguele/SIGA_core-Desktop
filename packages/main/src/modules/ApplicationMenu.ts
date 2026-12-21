import type {AppModule} from '../AppModule.js';
import type {ModuleContext} from '../ModuleContext.js';
import {Menu, type BaseWindow, type BrowserWindow, type MenuItemConstructorOptions} from 'electron';
import {openExternally} from './ExternalUrls.js';

/** O menu da app, em português. No Windows e no Linux fica escondido até se carregar em Alt. */
class ApplicationMenu implements AppModule {
  readonly #startUrl: URL;
  readonly #devTools: boolean;

  constructor({startUrl, devTools = false}: {startUrl: URL, devTools?: boolean}) {
    this.#startUrl = startUrl;
    this.#devTools = devTools;
  }

  async enable({app}: ModuleContext): Promise<void> {
    await app.whenReady();
    Menu.setApplicationMenu(Menu.buildFromTemplate(this.#template(app.name)));
  }

  /** A página aberta, se for do SIGA Plus; senão (página «Sem ligação»), a de início. */
  #currentPage(window: BaseWindow | undefined) {
    const current = (window as BrowserWindow | undefined)?.webContents?.getURL();
    return current?.startsWith(this.#startUrl.origin) ? current : this.#startUrl.href;
  }

  #template(appName: string): MenuItemConstructorOptions[] {
    const mac = process.platform === 'darwin';
    const start = this.#startUrl;

    return [
      ...(mac ? [{
        label: appName,
        submenu: [
          {role: 'about', label: `Acerca do ${appName}`},
          {type: 'separator'},
          {role: 'hide', label: `Ocultar o ${appName}`},
          {role: 'hideOthers', label: 'Ocultar os outros'},
          {role: 'unhide', label: 'Mostrar tudo'},
          {type: 'separator'},
          {role: 'quit', label: `Sair do ${appName}`},
        ],
      } satisfies MenuItemConstructorOptions] : []),
      {
        label: 'Ficheiro',
        submenu: [
          {
            label: 'Página inicial',
            accelerator: 'CmdOrCtrl+Shift+H',
            click: (_item, window) => void (window as BrowserWindow | undefined)?.loadURL(start.href),
          },
          {
            label: 'Abrir no navegador',
            click: (_item, window) => openExternally(this.#currentPage(window)),
          },
          {type: 'separator'},
          mac ? {role: 'close', label: 'Fechar a janela'} : {role: 'quit', label: 'Sair'},
        ],
      },
      {
        label: 'Editar',
        submenu: [
          {role: 'undo', label: 'Anular'},
          {role: 'redo', label: 'Refazer'},
          {type: 'separator'},
          {role: 'cut', label: 'Cortar'},
          {role: 'copy', label: 'Copiar'},
          {role: 'paste', label: 'Colar'},
          {role: 'selectAll', label: 'Seleccionar tudo'},
        ],
      },
      {
        label: 'Ver',
        submenu: [
          {role: 'reload', label: 'Recarregar'},
          {role: 'forceReload', label: 'Recarregar sem cache'},
          ...(this.#devTools ? [{role: 'toggleDevTools', label: 'Ferramentas de programador'} satisfies MenuItemConstructorOptions] : []),
          {type: 'separator'},
          {role: 'resetZoom', label: 'Tamanho normal'},
          {role: 'zoomIn', label: 'Aumentar'},
          {role: 'zoomOut', label: 'Diminuir'},
          {type: 'separator'},
          {role: 'togglefullscreen', label: 'Ecrã inteiro'},
        ],
      },
      ...(mac ? [{role: 'windowMenu', label: 'Janela'} satisfies MenuItemConstructorOptions] : []),
      {
        label: 'Ajuda',
        submenu: [
          {
            label: 'Validar um documento',
            click: () => openExternally(new URL('/validar', start).href),
          },
          {
            label: 'Abrir o site do SIGA Plus',
            click: () => openExternally(new URL('/', start).href),
          },
        ],
      },
    ];
  }
}

export function applicationMenu(...args: ConstructorParameters<typeof ApplicationMenu>) {
  return new ApplicationMenu(...args);
}
