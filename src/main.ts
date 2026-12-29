import { createApp } from './app.ts';
import { loadPresentation } from './content.ts';
import { h } from './dom.ts';

const root = document.querySelector<HTMLElement>('#app')!;

loadPresentation()
  .then((content) => createApp(root, content))
  .catch((error: unknown) => {
    console.error(error);
    root.replaceChildren(h('p', { class: 'load-error', role: 'alert' }, 'The presentation could not be loaded. Check that the data files are available, then reload the page.'));
  });
