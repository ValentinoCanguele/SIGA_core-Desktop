# SIGA Plus para computador

A app de computador do **SIGA Plus**, para Windows, macOS e Linux, feita com Electron.

A janela abre o SIGA Plus publicado em **https://escola.portal-siga.com**. É a mesma versão do navegador: cada melhoria publicada no SIGA Plus aparece logo na app, sem reinstalar nada.

## O que a app faz

- Abre directamente a área da escola (`/app`). Sem sessão iniciada, mostra a página de entrada.
- As ligações para outros sites, os ficheiros do arquivo e o «Ver o site» abrem no navegador do computador. A janela fica sempre no SIGA Plus.
- Sem internet, mostra «Sem ligação ao SIGA Plus» e volta a abrir sozinha quando a ligação regressa. Também se pode carregar em «Tentar novamente».
- Guarda uma cópia de segurança da escola por dia, numa pasta que a direcção escolhe uma vez (**Dados → Cópias**). Cada cópia traz as folhas para o Excel, as tabelas em bruto e a página «Consultar sem internet», que abre sem ligação.
- Lembra o tamanho e o lugar da janela.
- Tem o menu em português. No Windows e no Linux o menu fica escondido e aparece com a tecla <kbd>Alt</kbd>.
- Actualiza-se sozinha: descarrega a versão nova das [publicações deste repositório](../../releases) e instala-a quando se fecha a app.

### Segurança

O conteúdo vem da internet, por isso a página corre isolada:

- sem acesso ao Node nem ao Electron;
- na sandbox do Chromium;
- só navega em `escola.portal-siga.com`.

Do computador, a página só pode copiar para a área de transferência, mostrar avisos, passar a ecrã inteiro e escrever na pasta das cópias que a pessoa escolheu na janela do sistema. Não chega a mais nenhuma pasta. Câmara, microfone e localização ficam recusados.

### Os mesmos dados em todo o lado

A app não guarda dados da escola além das cópias que lhe pedirem. O que se faz aqui, no navegador ou na app Android vai para a mesma conta e a mesma base de dados, pela internet. Ao voltar à janela, a app vai buscar o que mudou nos outros aparelhos.

## Instalar

Na página das [publicações](../../releases), descarregue o instalador do seu sistema:

| Sistema | Ficheiro |
| --- | --- |
| Windows | `SIGA-Plus-<versão>-win-x64.exe` |
| macOS | `SIGA-Plus-<versão>-mac-arm64.dmg` |
| Linux | `SIGA-Plus-<versão>-linux-amd64.deb` ou `SIGA-Plus-<versão>-linux-x86_64.AppImage` |

Os instaladores ainda não têm assinatura digital, por isso o sistema avisa ao abrir:

- **Windows:** escolha «Mais informações» e depois «Executar mesmo assim».
- **macOS:** clique com o botão direito na app, escolha «Abrir» e confirme.

## Desenvolver

É preciso o Node.js 22.12 ou mais recente.

```bash
npm ci
npm start      # abre a app com o SIGA Plus publicado
```

Para trabalhar com o SIGA Plus local, arranque-o primeiro (`npm run dev` na pasta `app/web` do repositório SIGA-Plus) e depois use:

```bash
SIGA_URL=http://localhost:3000/app npm start
```

`SIGA_URL` aceita endereços `https`, e `http` só em `localhost`. Qualquer outro endereço é ignorado e a app abre o SIGA Plus publicado.

## Compilar e testar

```bash
npm run typecheck
npm run compile                  # instaladores em dist/
npm test -- --trace off          # abre a app compilada e verifica a janela, a segurança e o modo sem ligação
```

No Linux sem ecrã, os testes correm com `xvfb-run -- npm test -- --trace off`.

## Publicar uma versão

Cada push para `main` publica uma versão automaticamente. A CI (`.github/workflows/ci.yml`) faz três passos:

1. Compila os instaladores em Windows, Linux e macOS, e testa-os.
2. Cria a versão `v<maior>.<menor>.<n.º da execução>`, por exemplo `v1.0.12`, com os instaladores.
3. As apps já instaladas encontram essa versão e actualizam-se sozinhas.

Os pull requests só compilam e testam: não publicam nada.

## Organização

```
packages/
  entry-point.mjs        arranque: lê SIGA_URL e inicia a app
  dev-mode.js            modo de desenvolvimento (npm start)
  main/src/
    index.ts             junta os módulos da app
    startUrl.ts          o endereço que a janela abre
    offlinePage.ts       a página «Sem ligação ao SIGA Plus»
    windowState.ts       tamanho e lugar da janela
    modules/             janela, menu, segurança, permissões, actualizações…
tests/e2e.spec.ts        testes da app compilada (Playwright)
buildResources/icon.png  ícone do SIGA Plus
electron-builder.mjs     instaladores (Windows, macOS, Linux)
```

## Créditos

Este projecto parte do modelo [vite-electron-builder](https://github.com/cawa-93/vite-electron-builder), de Alex Kozack, publicado sob a licença MIT (ver `LICENSE`).
