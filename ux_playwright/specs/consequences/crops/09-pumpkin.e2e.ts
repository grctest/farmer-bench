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
 * Consequence audit: pumpkin - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk pumpkin field page (vines,
 * fruit set, GDD, frost outlook), the hand-pick work card with crew and
 * deadline, the holding store page with temperature and holding age, the buyer
 * contract card (`processor`, `food_hub`, `direct_csa`), and the sale gate
 * with fallback.
 *
 * Analysis (Partially supported): the Crop guide already carries pumpkin's
 * cool-holding band, harvest window and outlets, and the Storage desk explains
 * 10 °C chilling on a produce lot, but nothing on the field page shows fruit
 * set, frost outlook or the Oct 1-20 hand-pick deadline, there is no buyer
 * contract gate or fallback factor, and the engine's pumpkin chilling, frost
 * and bruise shares never reach a ticket.
 *
 * Results (prompt_results/consequences/crops/09-pumpkin): overall Partially
 * functional; gates 1-5, 7 and 9 functional (4 with a coupling limit; 6, 8 and
 * 10 partial); findings 1 high, 4 medium, 3 low - a failed specialty settlement
 * applies a per-bushel discount to a per-pound lot (P1), the 0.8 harvest
 * fallback contradicts the contract-strict gate (P2) and a signed contract does
 * not satisfy the harvest buyer-contract check (P3).
 */
const prompt = loadPrompt('consequences/crops/09-pumpkin.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The hand-pick card shows the Oct 1-20 window, the crew and the frost deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The harvest window is already published on the produce guide.
    await expect(office.getByText(/Harvest window: Oct 1 - Oct 20/)).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (Partially functional) - there is no hand-pick work card: no crew, no frost deadline and no pumpkin-specific harvest-deadline alert for the Oct 1-20 hand-pick, even though hand labour (3 crew, 8 h/ac, 12,000c/ac) really binds capacity and cash',
    );
    await expect(office.getByText(/crew/i).first()).toBeVisible();
    await expect(office.getByText(/frost deadline/i)).toBeVisible();
  });

  test('Holding temperature and the 10 °C chilling floor are visible at all times.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The catalog profile states the band and the chilling floor in words.
    await expect(office.getByText(/Cool holding/)).toBeVisible();
    await expect(office.getByText(/10-13 °C/)).toBeVisible();
    await expect(office.getByText(/below 10 °C chills the fruit/)).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (Partially functional) - the floor is catalog text only: no stored lot publishes its holding temperature or a live chilling knock, there is no cooler board, and no holding-temperature alert names a re-cool tool.',
    );
    await expect(office.getByRole('region', { name: /cooler/i })).toBeVisible();
  });

  test('Bruised, immature, chilled and over-held lots earn less at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The outlet list is published for pumpkins.
    await expect(office.getByText(/Outlets: /)).toBeVisible();
    test.fail(
      true,
      'gap: P1 - no lot-level grade or discount readout exists for bruised, immature, chilled or over-held pumpkins at any outlet; a failed specialty settlement applies a per-bushel discount to a per-pound lot and zeroes it',
    );
    await expect(office.getByText(/bruised/i).first()).toBeVisible();
    await expect(office.getByText(/over-held/i).first()).toBeVisible();
  });

  test('A refused lot shows the fallback price and cannot be relabelled into a premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText(/Outlets: /)).toBeVisible();
    test.fail(
      true,
      'gap: P2 - there is no pumpkin sale gate, so a refusal cannot show a fallback price or a relabel guard, and the 0.8 harvest fallback contradicts the contract-strict gate and persists after contracting',
    );
    await expect(office.getByText(/fallback/i).first()).toBeVisible();
  });

  test('Any holding-life value the engine does not produce is shown as unavailable, not invented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The desk is honest elsewhere: an unavailable value is said in words.
    await expect(office.getByText(/Not published/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no holding-life readout exists at all, so there is no per-value unavailable state on a holding store page; the catalog 7-14 day holding life is a note without a live clock',
    );
    await expect(office.getByText(/holding life.*(unavailable|not published)/i)).toBeVisible();
  });

  test('Crew size is a bounded stepper with a default, a cost preview and the frost deadline beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Crop catalog')).toBeVisible();
    test.fail(
      true,
      'gap: no hand-pick crew control exists, let alone a bounded stepper with a cost preview and the frost deadline beside it',
    );
    await expect(office.getByRole('spinbutton', { name: /crew/i })).toBeVisible();
    await expect(office.getByText(/frost deadline/i)).toBeVisible();
  });

  test('The holding temperature control is bounded at the 10 °C floor and carries the safe band in its label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText(/below 10 °C chills the fruit/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no holding temperature control; the 10-13 °C safe band is catalog copy, not a labelled, bounded input',
    );
    const control = office.getByRole('spinbutton', { name: /holding temperature/i });
    await expect(control).toBeVisible();
    await expect(control).toHaveAttribute('min', '10');
  });

  test('A buyer that cannot take the lot is disabled with its gate reason in text, and a fallback is selectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText(/Outlets: /)).toBeVisible();
    test.fail(
      true,
      'gap: P3 - the outlet list is informational text only: there is no buyer picker with a disabled outlet, its reason, or a fallback, and a signed specialty contract does not satisfy the harvest buyer-contract check',
    );
    const picker = office.getByRole('combobox', { name: /outlet/i });
    await expect(picker).toBeVisible();
    await picker.click();
    await expect(
      office.getByRole('option', { name: /cannot take|gate/i }).first(),
    ).toBeDisabled();
  });

  test('The hold and sale dialogs are 360 px overflow-free and axe serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: P1/P2 - there is no hold dialog and no pumpkin sale dialog to open on the Crops desk.',
    );
    await expect(page.getByRole('dialog', { name: /hold|sale/i })).toBeVisible();
  });
});
