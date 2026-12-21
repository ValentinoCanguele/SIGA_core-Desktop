import type {AppModule} from '../AppModule.js';
import type {ModuleContext} from '../ModuleContext.js';
import {shell} from 'electron';

/** O que se pode entregar ao sistema: páginas, e-mail e telefone. Nada de file:, javascript: e afins. */
const EXTERNAL_PROTOCOLS = new Set(['https:', 'http:', 'mailto:', 'tel:']);

/** Abre o endereço fora da app (no navegador, no programa de e-mail…), se for de um tipo seguro. */
export function openExternally(url: string): boolean {
  let protocol: string;
  try {
    protocol = new URL(url).protocol;
  } catch {
    return false;
  }
  if (!EXTERNAL_PROTOCOLS.has(protocol)) {
    return false;
  }
  shell.openExternal(url).catch(console.error);
  return true;
}

/**
 * A app tem uma janela só. O que o SIGA Plus manda abrir numa janela nova (o site público,
 * um ficheiro do arquivo, uma ligação externa) abre no navegador do computador.
 */
export class ExternalUrls implements AppModule {
  enable({app}: ModuleContext): Promise<void> | void {
    app.on('web-contents-created', (_, contents) => {
      contents.setWindowOpenHandler(({url}) => {
        openExternally(url);
        return {action: 'deny'};
      });
    });
  }
}

export function allowExternalUrls(...args: ConstructorParameters<typeof ExternalUrls>) {
  return new ExternalUrls(...args);
}
