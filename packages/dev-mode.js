import {build} from 'vite';
import path from 'path';

/**
 * Modo de desenvolvimento: compila o processo principal, abre a app e volta a abri-la
 * sempre que o código muda (ver o plugin em packages/main/vite.config.js).
 *
 * A janela abre o SIGA Plus publicado. Para trabalhar com o SIGA Plus local,
 * arranque-o (npm run dev, na pasta app/web do SIGA-Plus) e use:
 *   SIGA_URL=http://localhost:3000/app npm start
 */
const mode = 'development';
process.env.NODE_ENV = mode;
process.env.MODE = mode;

await build({
  mode,
  root: path.resolve('packages/main'),
});
