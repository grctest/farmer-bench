import { expect, test } from './helpers';
import { startFarm } from './helpers';

test('the start screen explains the loop', async ({ page }) => {
  await page.goto('/game');
  await expect(
    page.getByRole('heading', { name: 'Run a farm for a year.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Start farming' }),
  ).toBeVisible();
  await expect(page.getByText('How a turn works')).toBeVisible();
  await expect(page.getByText('Starting conditions')).toBeVisible();
});

test('a new farm shows the HUD, board, dock and tray', async ({ page }) => {
  await startFarm(page);
  await expect(page.getByRole('button', { name: /Next phase/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /This field/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^Home/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('button[data-farm-entity]').first()).toBeVisible();
});
