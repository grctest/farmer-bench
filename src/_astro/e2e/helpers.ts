import { expect, test as base, type Page } from '@playwright/test';

// @lat: [[livestock-systems#Livestock systems#Forage test turnaround]]
/** Opens Guided Farm, starts a fresh scored farm and dismisses the welcome card. */
export async function startFarm(
  page: Page,
  name = `E2E Acres ${Date.now()}`,
): Promise<void> {
  await page.goto('/game');
  await expect(
    page.getByRole('heading', { name: 'Run a farm for a year.' }),
  ).toBeVisible();
  await page.getByLabel('Farm name').fill(name);
  await page.getByRole('button', { name: 'Start farming' }).click();
  const welcome = page.getByRole('dialog');
  await expect(welcome).toBeVisible();
  await welcome.getByRole('button', { name: 'Start farming' }).click();
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/**
 * Test with farm cleanup. The API allows four active farms at a time, so a
 * test that started one ends it before the next test runs.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await use(page);
    await page.keyboard.press('Escape').catch(() => undefined);
    const end = page.getByRole('button', { name: 'End run' });
    if (await end.isVisible().catch(() => false)) {
      await end
        .click({ timeout: 5_000 })
        .catch(() => undefined);
    }
  },
});

export { expect };
