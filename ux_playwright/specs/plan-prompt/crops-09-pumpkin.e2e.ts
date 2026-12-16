import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Pumpkins - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the late-spring plan board, the flowering
 * pollination card, the hand-harvest banner, the cool-holding card and the
 * contract delivery screen.
 *
 * Analysis (Partially supported): pumpkins carry a real produce profile, the
 * strongest pollination response in the game, a modelled hand-harvest crew and
 * a fresh-market cool-holding programme, and the produce guide card shows the
 * 10-13 °C holding band with outlets, but there is no crew picker on the
 * harvest, no dedicated holding panel with a shelf-life clock, and the contract
 * that gates the crop is never explained before planting.
 *
 * Results (prompt_results/entity-readiness/crops/pumpkin): partially
 * functional; findings 1 high, 7 medium, 5 low - the zoned growth path bypasses
 * every daily quality channel (PUM-01), zoned harvest omits the pollination
 * value factor (PUM-02), pumpkin has no water-stress Ky entry (PUM-03) and
 * hives cannot be rented without an apiary (PUM-04).
 */
const prompt = loadPrompt('plan-prompt/crops-09-pumpkin.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands before planting that pumpkins need a buyer and hand labour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The produce card publishes the holding profile and the outlets.
    await expect(office.getByText('Produce holding')).toBeVisible();
    await expect(office.getByText(/Outlets:/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no hand-harvest badge and no contract-gate card - the strict sale refusal only arrives at sale, after a whole season of work. Hand harvest is 3 crew / 8 h per acre / $120 per acre, and PUM-07 makes the readout worse: contractSettlement says spot_fallback while the strict sale path refuses an unsigned pumpkin lot',
    );
    await expect(office.getByText(/signed buyer|contract gate/i).first()).toBeVisible();
  });

  test('Pollination status and fruit set are visible through flowering.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The produce card carries a pollination badge.
    await expect(office.getByText(/Pollination/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the strong effect is a badge plus a factor chip, with no hive cost, no expected pounds and no fruit-set estimate through flowering. Pumpkin needs 1 hive/ac at sensitivity 1 - the strongest band - but PUM-01 means a zoned stand never even sees the pollination deficit in growth and PUM-02 drops it at zoned harvest',
    );
    await expect(office.getByText(/fruit set/i).first()).toBeVisible();
  });

  test('The hand-harvest dialog previews crew cost and expected pounds.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest action exposes only machine and operator; the hand-harvest crew, hours and cost are only returned after submission, and no expected pounds are previewed. The engine queues with HAND_HARVEST_CREW_REQUIRED and books 12,000c/ac of labour when the crew window is covered',
    );
    await expect(office.getByText(/expected pounds/i)).toBeVisible();
  });

  test('Holding past the window or below 10 °C produces a clear, explained loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The chilling rule is stated on the produce card.
    await expect(
      office.getByText(/below 10 °C chills the fruit/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: holding is a passive list - there is no shelf-life bar, no projected grade loss and no "deliver now" recommendation, so the loss is never explained. The engine already holds 7-14 days at 10-13 C, writes grade chilled below 10 C (PUMPKIN_CHILLING_INJURY_MAX_C) and rots the lot at >= 20% holding loss',
    );
    await expect(office.getByText(/grade loss|chilling injury/i).first()).toBeVisible();
  });

  test('A bruised or immature lot earns less with the reason shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: bruise and frost reasons are buried in a generic outcome line; the lot card shows a grade but not why it fell. The grade discounts already exist (C 0.28, B 0.10, immature 0.20, chilled 0.25, sample 0.15) and rough hand-picking stamps an 18% bruise floor',
    );
    await expect(office.getByText(/bruis/i).first()).toBeVisible();
  });

  test('A contract rejection offers a direct-market fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Direct outlets (local, CSA, food hub) are already published.
    await expect(office.getByText(/Outlets:/)).toBeVisible();
    test.fail(
      true,
      'gap: the contract-or-direct story is not explained and a rejection has no fallback path beside it (the sale path strictly refuses an unsigned pumpkin lot with noContractRefusal while the harvest value still applies the 0.8 contract factor)',
    );
    await expect(office.getByText(/fallback/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or worker/buyer id appears on a player surface; crews and buyers are chosen by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: field and lot ids appear in mono as primary labels, and there is no crew or buyer picker at all',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('combobox', { name: /buyer/i }),
    ).toBeVisible();
  });

  test('Crew hours and hive counts are bounded, unit-labelled and defaulted, and unavailable workers carry a visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest form has no crew input and no hive stepper - unavailable workers are never listed with a reason',
    );
    await expect(
      office.getByRole('spinbutton', { name: /hours/i }),
    ).toHaveAttribute('max', /\d+/);
  });

  test("The holding panel shows the temperature in the player's unit, the chilling threshold by name, and days held beside shelf life left; a missing reading reads \"not published\".", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The holding band and the chilling threshold are named in text.
    await expect(office.getByText(/10-13 °C/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no dedicated holding panel - only a static band sentence on the produce card, with no days held beside shelf life left and no "not published" for a missing reading',
    );
    await expect(office.getByText(/shelf life left/i)).toBeVisible();
  });

  test('Hand harvest shows cost and expected pounds before commitment and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no hand-harvest dialog exists, so neither the labour cost preview nor a hand-harvest receipt can be shown',
    );
    await expect(office.getByText(/labour cost/i)).toBeVisible();
  });

  test('The holding countdown carries text plus bar (never colour alone), is axe-clean, and the dialogs fit 360 px with 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no holding countdown bar; only the crop desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('progressbar')
        .first(),
    ).toBeVisible();
  });

  test('A test names the behaviour: a holding temperature below 10 °C renders a chilling-injury warning, not a longer shelf life.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByText(/below 10 °C chills the fruit/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the chilling rule is a static sentence; no holding temperature can be set, so no warning is rendered for a below-10 °C setting',
    );
    await expect(office.getByRole('alert')).toContainText(/chilling/i);
  });
});
