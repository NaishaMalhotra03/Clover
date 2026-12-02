export function isLocalHost(host: string) {
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost');
}
export function safeHttps(value: string | undefined) {
  if (!value) return '';
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : ''; } catch { return ''; }
}
export function downloadLink(origin: string, configured?: string) {
  const configuredHttps = safeHttps(configured);
  const base = configuredHttps ? new URL(configuredHttps).origin : new URL(origin).origin;
  return new URL('/download', base).href;
}
