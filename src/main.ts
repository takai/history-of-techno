import { loadPresentation } from './content.ts';
import { h } from './dom.ts';
import { MESSAGES } from './i18n.ts';
import { applyDocumentLanguage, currentLocale, startPresentation } from './language.ts';

const root = document.querySelector<HTMLElement>('#app')!;

loadPresentation()
  .then((contents) => startPresentation(root, contents))
  .catch((error: unknown) => {
    console.error(error);
    const locale = currentLocale();
    applyDocumentLanguage(locale);
    root.replaceChildren(h('p', { class: 'load-error', role: 'alert' }, MESSAGES[locale].loadFailed));
  });
