import {app, screen, type BrowserWindow, type Rectangle} from 'electron';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

export const MIN_WIDTH = 900;
export const MIN_HEIGHT = 600;

type WindowState = {
  bounds: Partial<Rectangle> & {width: number; height: number};
  maximized: boolean;
};

const DEFAULT_STATE: WindowState = {bounds: {width: 1280, height: 820}, maximized: false};

const stateFile = () => join(app.getPath('userData'), 'janela.json');

const overlaps = (a: Rectangle, b: Rectangle) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/**
 * O tamanho e o lugar em que a janela ficou da última vez.
 * A posição só se repõe se ainda cair num ecrã ligado (um monitor que foi desligado não engole a janela).
 * Só se chama depois de a app estar pronta (`screen` não existe antes).
 */
export function loadWindowState(): WindowState {
  try {
    const saved = JSON.parse(readFileSync(stateFile(), 'utf8'));
    const {x, y, width, height} = saved?.bounds ?? {};
    if (!Number.isFinite(width) || !Number.isFinite(height)) {
      return DEFAULT_STATE;
    }

    const bounds: WindowState['bounds'] = {
      width: Math.max(MIN_WIDTH, Math.round(width)),
      height: Math.max(MIN_HEIGHT, Math.round(height)),
    };
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const rect = {x: Math.round(x), y: Math.round(y), width: bounds.width, height: bounds.height};
      if (screen.getAllDisplays().some(d => overlaps(d.workArea, rect))) {
        Object.assign(bounds, {x: rect.x, y: rect.y});
      }
    }

    return {bounds, maximized: saved.maximized === true};
  } catch {
    return DEFAULT_STATE;
  }
}

/** Guarda o tamanho, o lugar e se está maximizada, sempre que mudam (com uma pequena espera). */
export function trackWindowState(window: BrowserWindow) {
  let timer: NodeJS.Timeout | undefined;

  const save = () => {
    clearTimeout(timer);
    if (window.isDestroyed() || window.isMinimized() || window.isFullScreen()) {
      return;
    }
    try {
      writeFileSync(stateFile(), JSON.stringify({bounds: window.getNormalBounds(), maximized: window.isMaximized()}));
    } catch {
      // sem disco para escrever: abre no tamanho de origem da próxima vez
    }
  };

  const saveSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(save, 500);
  };

  window.on('resize', saveSoon);
  window.on('move', saveSoon);
  window.on('maximize', saveSoon);
  window.on('unmaximize', saveSoon);
  window.on('close', save);
}
