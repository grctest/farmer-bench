import { expect, test } from './helpers';
import { startFarm } from './helpers';

test('the recommended chore opens the action dialog and Escape closes it', async ({
  page,
}) => {
  await startFarm(page);
  const doIt = page.getByRole('button', { name: 'Do it' });
  await expect(doIt).toBeVisible();
  await doIt.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/details/i)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('a chore chip opens its dialog with a review step', async ({ page }) => {
  await startFarm(page);
  const chip = page.locator('button[data-game-action]').first();
  await chip.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Review' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
