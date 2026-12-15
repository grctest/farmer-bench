import { expect, test } from './helpers';
import { startFarm } from './helpers';

test('hovering and selecting a field updates the inspector, card and dock', async ({
  page,
}) => {
  await startFarm(page);
  const fields = page.locator('button[data-farm-entity="field"]');
  test.skip((await fields.count()) === 0, 'this farm has no fields');
  const field = fields.first();
  const label = (await field.getAttribute('aria-label')) ?? 'Field';
  await field.hover();
  await expect(page.getByTestId('board-inspector')).toContainText(
    label.split(',')[0] ?? label,
  );
  await field.click();
  await expect(field).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('selected-entity')).toContainText('Field');
  await expect(page.getByRole('tab', { name: /This field/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('selecting a herd switches the dock to the herd intent', async ({
  page,
}) => {
  await startFarm(page);
  const herds = page.locator('button[data-farm-entity="herd"]');
  test.skip((await herds.count()) === 0, 'this farm has no herds');
  await herds.first().click();
  await expect(page.getByRole('tab', { name: /This herd/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('the board explains itself on hover', async ({ page }) => {
  await startFarm(page);
  await expect(page.getByTestId('board-inspector')).toContainText(
    'Hover or focus a card',
  );
  const card = page.locator('button[data-farm-entity]').first();
  await card.focus();
  await expect(page.getByTestId('board-inspector')).not.toContainText(
    'Hover or focus a card',
  );
});
