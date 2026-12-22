import type {ElectronApplication, JSHandle, Page} from 'playwright';
import {_electron as electron} from 'playwright';
import {expect, test} from '@playwright/test';
import type {BrowserWindow} from 'electron';
import {globSync} from 'glob';
import {platform} from 'node:process';
import {createServer, type Server} from 'node:http';
import type {AddressInfo} from 'node:net';

process.env.PLAYWRIGHT_TEST = 'true';

/** Uma página no lugar do SIGA Plus, servida no próprio computador: os testes não dependem da internet. */
const sigaPage = (heading: string) => `<!doctype html>
<html lang="pt">
<head><meta charset="utf-8"><title>SIGA Plus (teste)</title></head>
<body>
  <h1>${heading}</h1>
  <a id="fora" href="https://example.com/fora">Site de fora</a>
  <button id="janela" type="button" onclick="window.open('https://example.com/janela')">Janela nova</button>
  <a id="dentro" href="/outra">Outra página do SIGA</a>
</body>
</html>`;

function startSigaServer(port = 0): Promise<Server> {
  const server = createServer((req, res) => {
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
    res.end(sigaPage(req.url === '/outra' ? 'Outra página' : 'SIGA Plus de teste'));
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

const serverUrl = (server: Server) => `http://127.0.0.1:${(server.address() as AddressInfo).port}/app`;

function executablePath() {
  // O nome do executável vem de executableName/productName, em electron-builder.mjs.
  // `dist` pode ter também a versão de outro sistema, que aqui não arranca.
  const pattern = platform === 'darwin' ? 'dist/mac*/*.app/Contents/MacOS/*'
    : platform === 'win32' ? 'dist/win*-unpacked/siga-plus.exe' : 'dist/linux*-unpacked/siga-plus';
  const [path] = globSync(pattern);
  if (!path) {
    throw new Error(`Executável da app não encontrado (${pattern}). Corra antes: npm run compile`);
  }
  return path;
}

async function launch(sigaUrl: string): Promise<ElectronApplication> {
  const app = await electron.launch({
    executablePath: executablePath(),
    args: ['--no-sandbox'],
    env: {...process.env, SIGA_URL: sigaUrl},
  });
  app.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(`[electron][${msg.type()}] ${msg.text()}`);
    }
  });
  return app;
}

test.describe.configure({mode: 'serial'});

test.describe('Com o SIGA Plus a responder', () => {
  let server: Server;
  let app: ElectronApplication;
  let page: Page;
  let sigaUrl: string;

  test.beforeAll(async () => {
    server = await startSigaServer();
    sigaUrl = serverUrl(server);
    app = await launch(sigaUrl);
    page = await app.firstWindow();
    await page.waitForLoadState('load');
  });

  test.afterAll(async () => {
    await app?.close();
    server?.close();
  });

  test('a janela abre visível, sem falhas e sem ferramentas de programador', async () => {
    const window: JSHandle<BrowserWindow> = await app.browserWindow(page);
    const state = await window.evaluate((w) => new Promise<{visible: boolean; devTools: boolean; crashed: boolean}>((resolve) => {
      const get = () => ({visible: w.isVisible(), devTools: w.webContents.isDevToolsOpened(), crashed: w.webContents.isCrashed()});
      if (w.isVisible()) resolve(get()); else w.once('show', () => resolve(get()));
    }));

    expect(state.crashed, 'A app foi abaixo').toBe(false);
    expect(state.visible, 'A janela não ficou visível').toBe(true);
    expect(state.devTools, 'As ferramentas de programador estavam abertas').toBe(false);
  });

  test('abre o endereço do SIGA Plus', async () => {
    expect(page.url()).toBe(sigaUrl);
    await expect(page.getByRole('heading', {name: 'SIGA Plus de teste'})).toBeVisible();
  });

  test('a página não tem acesso ao Node nem ao Electron', async () => {
    const window: JSHandle<BrowserWindow> = await app.browserWindow(page);
    const prefs = await window.evaluate((w) => w.webContents.getLastWebPreferences());
    expect(prefs?.sandbox).toBe(true);
    expect(prefs?.contextIsolation).toBe(true);
    expect(prefs?.nodeIntegration).toBe(false);

    const exposed = await page.evaluate(() => ({
      require: typeof (globalThis as any).require,
      process: typeof (globalThis as any).process,
    }));
    expect(exposed).toEqual({require: 'undefined', process: 'undefined'});
  });

  test('dentro do SIGA Plus navega normalmente', async () => {
    await page.click('#dentro');
    await expect(page.getByRole('heading', {name: 'Outra página'})).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/outra');
  });

  test('ligações para fora abrem no navegador, e a janela fica no SIGA Plus', async () => {
    await app.evaluate(({shell}) => {
      (globalThis as any).__abertos = [];
      shell.openExternal = async (url: string) => {
        (globalThis as any).__abertos.push(url);
      };
    });

    // Clique pela própria página: a navegação para fora é cancelada, e o page.click()
    // do Playwright ficaria à espera dela.
    await page.evaluate(() => {
      document.getElementById('fora')!.click();
      document.getElementById('janela')!.click();
    });
    await expect.poll(() => app.evaluate(() => [...(globalThis as any).__abertos as string[]].sort()))
      .toEqual(['https://example.com/fora', 'https://example.com/janela']);

    expect(new URL(page.url()).origin).toBe(new URL(sigaUrl).origin);
    expect(app.windows()).toHaveLength(1);
  });
});

test.describe('Sem ligação ao SIGA Plus', () => {
  let app: ElectronApplication;
  let server: Server | undefined;

  test.afterAll(async () => {
    await app?.close();
    server?.close();
  });

  test('mostra «Sem ligação» e volta ao SIGA Plus com «Tentar novamente»', async () => {
    // Uma porta livre, ainda sem ninguém a ouvir.
    const probe = await startSigaServer();
    const port = (probe.address() as AddressInfo).port;
    await new Promise((resolve) => probe.close(resolve));

    app = await launch(`http://127.0.0.1:${port}/app`);
    const page = await app.firstWindow();

    await expect(page.getByRole('heading', {name: 'Sem ligação ao SIGA Plus'})).toBeVisible();

    server = await startSigaServer(port);
    await page.getByRole('button', {name: 'Tentar novamente'}).click();
    await expect(page.getByRole('heading', {name: 'SIGA Plus de teste'})).toBeVisible();
  });
});
