import AxeBuilder from '@axe-core/playwright';
import { expect, startFarm, test } from './helpers';

function blocking<T extends { readonly impact?: string | null }>(
  violations: readonly T[],
): readonly T[] {
  return violations.filter(
    (violation) =>
      violation.impact === 'serious' || violation.impact === 'critical',
  );
}

test('the start screen passes an axe scan', async ({ page }) => {
  await page.goto('/game');
  const results = await new AxeBuilder({ page }).analyze();
  expect(blocking(results.violations).map((violation) => violation.id)).toEqual(
    [],
  );
});

test('the farm screen passes an axe scan', async ({ page }) => {
  await startFarm(page);
  const results = await new AxeBuilder({ page }).analyze();
  expect(blocking(results.violations).map((violation) => violation.id)).toEqual(
    [],
  );
});

test('the action dialog passes an axe scan', async ({ page }) => {
  await startFarm(page);
  await page.getByRole('button', { name: 'Do it' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(blocking(results.violations).map((violation) => violation.id)).toEqual(
    [],
  );
});
