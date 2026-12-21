/// <reference types="vite/client" />

/**
 * Variáveis de ambiente que o Vite injecta no processo principal.
 * Só as que começam por `VITE_` chegam ao código.
 *
 * @see https://vitejs.dev/guide/env-and-mode.html#env-files
 */
interface ImportMetaEnv {
  /** Versão da app, quando o build a define. */
  readonly VITE_APP_VERSION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
