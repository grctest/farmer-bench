import { expect, test } from './helpers';
import { startFarm } from './helpers';

test('? opens the shortcut help and j opens the journal', async ({ page }) => {
  await startFarm(page);
  await page.keyboard.press('?');
  const help = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(help).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await page.keyboard.press('j');
  await expect(page.getByRole('tab', { name: /^Journal/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});
