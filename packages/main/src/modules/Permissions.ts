import type {AppModule} from '../AppModule.js';
import type {ModuleContext} from '../ModuleContext.js';
import {session} from 'electron';

/**
 * O que o SIGA Plus pode pedir ao computador: copiar para a área de transferência, avisos e ecrã inteiro.
 * Câmara, microfone, localização e o resto ficam recusados, e nada é dado a outros sites.
 */
const ALLOWED_PERMISSIONS = new Set(['clipboard-sanitized-write', 'notifications', 'fullscreen']);

class Permissions implements AppModule {
  readonly #allowedOrigins: Set<string>;

  constructor(allowedOrigins: Set<string>) {
    this.#allowedOrigins = allowedOrigins;
  }

  #allowed(permission: string, requestingUrl: string | undefined) {
    if (!ALLOWED_PERMISSIONS.has(permission) || !requestingUrl) {
      return false;
    }
    try {
      return this.#allowedOrigins.has(new URL(requestingUrl).origin);
    } catch {
      return false;
    }
  }

  async enable({app}: ModuleContext): Promise<void> {
    await app.whenReady();
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback, details) => {
      callback(this.#allowed(permission, details.requestingUrl));
    });
    session.defaultSession.setPermissionCheckHandler((_contents, permission, requestingOrigin) => {
      return this.#allowed(permission, requestingOrigin);
    });
  }
}

export function restrictPermissions(...args: ConstructorParameters<typeof Permissions>) {
  return new Permissions(...args);
}
