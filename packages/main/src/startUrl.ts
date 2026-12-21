/** O SIGA Plus publicado: a área da escola, que manda para o início de sessão quando é preciso. */
export const DEFAULT_START_URL = 'https://escola.portal-siga.com/app';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * O endereço que a janela abre.
 *
 * Aceita https, e http só no próprio computador (o servidor de desenvolvimento).
 * Qualquer outra coisa é ignorada, com um aviso, e abre-se o SIGA Plus publicado:
 * um engano na configuração não pode deixar a app parada nem apontada para um site sem cifra.
 */
export function resolveStartUrl(value?: string | null): URL {
  const raw = value?.trim();
  if (!raw) {
    return new URL(DEFAULT_START_URL);
  }

  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname))) {
      return url;
    }
  } catch {
    // endereço inválido: cai no aviso abaixo
  }

  console.warn(`SIGA_URL ignorado (use https, ou http em localhost): ${raw}`);
  return new URL(DEFAULT_START_URL);
}
