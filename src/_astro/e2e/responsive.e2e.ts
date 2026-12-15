import { expect, test } from './helpers';
import { startFarm } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('the farm screen does not overflow a phone width', async ({ page }) => {
  await startFarm(page);
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
});
