import { createApp } from './app.ts';
import type { Content } from './content.ts';
import { MESSAGES, initialLocale, localeUrl, type Locale } from './i18n.ts';
import { readSetting, saveSetting } from './settings.ts';

const STORAGE_KEY = 'lang';

export const currentLocale = () => initialLocale(window.location.search, readSetting(STORAGE_KEY));

export function applyDocumentLanguage(locale: Locale): void {
  document.documentElement.lang = locale;
  document.querySelector('meta[name="description"]')?.setAttribute('content', MESSAGES[locale].description);
}

/** Runs the presentation in the chosen language, and rebuilds it on the same slide when the language is switched. */
export function startPresentation(root: HTMLElement, contents: Record<Locale, Content>): () => void {
  let stop = () => {};
  const open = (locale: Locale) => {
    stop();
    applyDocumentLanguage(locale);
    stop = createApp(root, contents[locale], (next) => {
      saveSetting(STORAGE_KEY, next);
      window.history.replaceState(window.history.state, '', localeUrl(window.location.href, next));
      open(next);
      root.querySelector<HTMLElement>('.language')?.focus();
    });
  };
  open(currentLocale());
  return () => stop();
}
