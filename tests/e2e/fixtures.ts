import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

/** Replaces YouTube with a blank page, so the tests need no network access. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/youtube/, (route) => route.fulfill({ contentType: 'text/html', body: '<title>player</title>' }));
    await use(context);
  },
});
