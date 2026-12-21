import {AbstractSecurityRule} from './AbstractSecurityModule.js';
import type * as Electron from 'electron';
import {openExternally} from './ExternalUrls.js';

/**
 * A janela só navega dentro do SIGA Plus. Uma ligação para outro site não a leva para lá:
 * abre no navegador do computador.
 *
 * @see https://www.electronjs.org/docs/latest/tutorial/security#13-disable-or-limit-navigation
 */
export class BlockNotAllowedOrigins extends AbstractSecurityRule {
  readonly #allowedOrigins: Set<string>;

  constructor(allowedOrigins: Set<string> = new Set) {
    super();
    this.#allowedOrigins = structuredClone(allowedOrigins);
  }

  applyRule(contents: Electron.WebContents): Promise<void> | void {
    contents.on('will-navigate', (event, url) => {
      let origin: string;
      try {
        origin = new URL(url).origin;
      } catch {
        origin = '';
      }
      if (this.#allowedOrigins.has(origin)) {
        return;
      }

      event.preventDefault();
      openExternally(url);
    });

    contents.on('will-attach-webview', (event) => event.preventDefault());
  }
}

export function allowInternalOrigins(...args: ConstructorParameters<typeof BlockNotAllowedOrigins>): BlockNotAllowedOrigins {
  return new BlockNotAllowedOrigins(...args);
}
