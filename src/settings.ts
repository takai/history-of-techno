/** Browsers can block storage. A setting then lasts only as long as the page keeps it. */
export function readSetting(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function saveSetting(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* See readSetting. */ }
}
