import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: sugar beet - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk beet card (stage, GDD,
 * defoliation, frost risk), the clamp board (days held, temperature,
 * protection, sugar and tare estimates), the lift dialog, and the coop delivery
 * gate with its sample verdict.
 *
 * Analysis (Partially supported): beets can be planted, lifted into a clamp,
 * protected and delivered through generic actions, and the storage passport
 * shows the clamp condition, but sugar and tare, the value factor, the 10-30
 * day clamp clock, the protection price against projected loss and the coop
 * delivery gate are never shown, so the two numbers that decide the load's pay
 * stay hidden.
 *
 * Results (prompt_results/consequences/crops/13-sugar-beet): overall Partially
 * functional; gates 2, 6, 7 and 9 supported (all other gates partial); findings 1 high, 3 medium - the mandatory post-beet plow is
 * bypassable through the default zoned planting path (SB-1), root storage
 * grants protected clamp status for free (SB-2), a value factor above 1 can
 * never lift cash (SB-3) and defoliation timing has no work-order gate or grade
 * effect (SB-4).
 */
const prompt = loadPrompt('consequences/crops/13-sugar-beet.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Storage desk (clamp) open. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('GDD and frost risk are visible before the roots are lost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (supported with one missing channel) - GDD is only a percentage chip and frost risk has no beet row; neither is tied to root loss or a lift deadline.',
    );
    await expect(office.getByText(/GDD/).first()).toBeVisible();
    await expect(office.getByText(/frost risk/i)).toBeVisible();
  });

  test('Clamp days and temperature are shown with a sugar-loss projection.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: SB-2 - sugar and tare are not in the storage lot projection, there is no 10-30 day clamp clock or sugar-loss projection (only days held on the passport and a post-hoc over-30 alert), and root storage grants protected clamp status for free.',
    );
    await expect(storage.getByText(/sugar loss/i)).toBeVisible();
    // The clamp clock is the 10-30 day window.
    await expect(storage.getByText(/10-30/).first()).toBeVisible();
  });

  test('The protection price is shown against the projected loss before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: SB-2 - protect_clamp hides inside a manage_storage select and the price is never shown against the projected sugar loss before paying; storage grants the protected status without the paid service.',
    );
    await expect(storage.getByText(/protect/i).first()).toBeVisible();
    await expect(storage.getByText(/projected loss/i)).toBeVisible();
  });

  test('Every outlet consumes the same sugar and tare truth; no relabel lifts a sample lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: SB-3 and Gate 8 (partial) - sugar and tare are invisible on every surface, so no outlet can consume them and no relabel guard can be shown, and a value factor above 1 can never lift cash.',
    );
    await expect(storage.getByText(/sugar/i).first()).toBeVisible();
    await expect(storage.getByText(/tare/i).first()).toBeVisible();
  });

  test('Feed diversion posts once and leaves no saleable lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 7 (supported) prices diversion, but there is no feed-diversion flow for a beet clamp, so neither the single posting nor the removal of the saleable lot is shown.',
    );
    await expect(storage.getByText(/feed diversion/i)).toBeVisible();
  });

  test('Clamp state, rotation pressure and the plow obligation survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: SB-1 and Gate 5 (supported for state persistence; partial for obligation enforcement) - the plow obligation only exists as an alert, it is bypassable through the default zoned planting path, and no clamp-state or receivable carry line is shown across the year boundary.',
    );
    await expect(office.getByText(/plow obligation/i)).toBeVisible();
  });

  test('Protection is one confirmed paid action per lot with its receipt and no repeat charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: SB-2 - protection has no dedicated action, receipt or repeat-charge guard on the clamp board.',
    );
    await expect(storage.getByText(/no repeat charge/i)).toBeVisible();
  });

  test('The delivery quote is labelled an estimate, shows the value-factor band and never promises above the settled cap.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: SB-3 - no delivery quote surface exists: sugar, tare and the value factor are never previewed, so neither a band nor a cap can be shown, and the >1 factor never raises cash.',
    );
    await expect(storage.getByText(/value factor/i)).toBeVisible();
    await expect(storage.getByText(/estimate/i).first()).toBeVisible();
    await expect(storage.getByText(/cap/i).first()).toBeVisible();
  });

  test('A clamp lot without a temperature reading shows "unavailable", never 0 °C.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 gap - optional lot fields render as nothing when absent, so an unread clamp looks safe instead of saying "unavailable".',
    );
    await expect(storage.getByText(/unavailable/i).first()).toBeVisible();
    await expect(storage.getByText('0 °C')).toHaveCount(0);
  });

  test('The protect dialog shows the price against projected sugar loss before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: SB-2 - no protect dialog exists on the clamp board, so price-versus-loss cannot be shown before Confirm.',
    );
    await expect(storage.getByText(/sugar saved/i)).toBeVisible();
  });

  test('The clamp board and delivery gate are 360 px overflow-free and axe serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Storage desk has a serious axe violation (label-content-name-mismatch) and there is no clamp board or delivery gate to check.',
    );
    await axeClean(page, { dialog: true });
    await expect(storage.getByRole('region', { name: /clamp/i })).toBeVisible();
  });
});
