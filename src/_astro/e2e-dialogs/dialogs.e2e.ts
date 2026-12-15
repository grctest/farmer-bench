import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const DIALOGS: readonly (readonly [string, 'default' | 'filled' | 'invalid'])[] =
  [
    ['order-input', 'filled'],
    ['plant', 'filled'],
    ['buy-livestock', 'filled'],
    ['assign-task', 'filled'],
    ['manage-workforce', 'filled'],
    ['sell', 'filled'],
    ['inventory', 'default'],
    ['tool:repay_term_loan', 'filled'],
  ];

function harnessUrl(action: string, state: string): string {
  return `/dev/dialog-harness?action=${encodeURIComponent(action)}&state=${state}`;
}

function slug(action: string): string {
  return action.replace(/[^a-z0-9]+/gi, '-');
}

test.describe('dialog harness', () => {
  for (const [action, state] of DIALOGS) {
    test(`${action} renders accessibly`, async ({ page }) => {
      await page.goto(harnessUrl(action, state));
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(page).toHaveScreenshot(`${slug(action)}.png`);
      const results = await new AxeBuilder({ page })
        .include('[role="dialog"]')
        .analyze();
      const blocking = results.violations.filter(
        (violation) =>
          violation.impact === 'serious' || violation.impact === 'critical',
      );
      expect(
        blocking.map((violation) => `${violation.id}: ${violation.help}`),
      ).toEqual([]);
    });
  }

  test('order receipt stays in the dialog', async ({ page }) => {
    await page.goto(harnessUrl('order-input', 'filled'));
    await page.getByRole('button', { name: 'Review' }).click();
    await page.getByRole('button', { name: 'Do it' }).click();
    await expect(
      page.getByRole('img', { name: 'Settled stamp' }),
    ).toBeVisible();
    await expect(page.getByText(/That is done/)).toBeVisible();
    await expect(page).toHaveScreenshot('order-input-receipt.png');
  });

  test('an invalid quantity blocks Review with an explanation', async ({
    page,
  }) => {
    await page.goto(harnessUrl('order-input', 'invalid'));
    await expect(page.getByRole('button', { name: 'Review' })).toBeDisabled();
    await expect(
      page.getByText(/Must be at least|This field is required/).first(),
    ).toBeVisible();
  });

  test('focus starts on a field and Escape guards unsaved edits', async ({
    page,
  }) => {
    await page.goto(harnessUrl('order-input', 'filled'));
    await expect(page.locator('[data-field]').first()).toBeFocused();
    await page.getByLabel('Quantity', { exact: true }).fill('25');
    await page.keyboard.press('Escape');
    await expect(page.getByText('Discard your changes?')).toBeVisible();
  });

  test('no guided dialog overflows horizontally on a phone', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const action of [
      'order-input',
      'plant',
      'manage-workforce',
      'tool:repay_term_loan',
    ]) {
      await page.goto(harnessUrl(action, 'filled'));
      await expect(page.getByRole('dialog')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `${action} overflows at 360px`).toBe(false);
    }
  });
});
