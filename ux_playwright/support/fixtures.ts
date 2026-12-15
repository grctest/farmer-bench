import { expect, test as base } from '@playwright/test';
import { startFarm, stopAllSessions } from './flows.ts';
import { plainLanguage } from './probes.ts';

/**
 * The shared fixture: every spec starts from a fresh farm in Guided Farm, and
 * every assertion goes through the probe library in `probes.ts`.
 *
 * The specs are constructed from `gameplay_ux_prompts/`; they run against the
 * Elysia app that serves the built web client on one origin (see
 * `playwright.config.ts`).
 */
export { startFarm };

/**
 * Test with farm cleanup. The API allows four active farms at a time, so a
 * test that started one ends it before the next test runs.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await use(page);
    // Stop sessions through the API rather than the button: a test that
    // failed mid-dialog must not hang the teardown waiting on the UI.
    await stopAllSessions(page.request).catch(() => undefined);
  },
});

/**
 * The three criteria almost every prompt repeats, written once. The titles
 * stay generic on purpose: the prompt-specific version of each criterion stays
 * as its own test, so a passing shared check never overclaims that the
 * prompt's own flow is covered.
 */
export function sharedChecks(): void {
  test('the Guided Farm reads as plain language, with no JSON or tool names', async ({
    page,
  }) => {
    await startFarm(page);
    await plainLanguage(page);
  });

  test('an expensive or irreversible action shows a preview before it is confirmed', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    test.skip(
      (await chore.count()) === 0,
      'this farm has no open chore to preview',
    );
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
  });

  test('a turn result is visible in the farm journal and can be inspected', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
  });
}

export { expect };
