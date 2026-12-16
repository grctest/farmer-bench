import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Irrigation window, stage weights and energy - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Irrigation` card on the farmstead map, a
 * daily planner strip, field water chips, suggestion cards ("Corn in Field 2 is
 * flowering - irrigate today"), journal and inbox.
 *
 * Analysis (Partially supported): the Water & Energy desk already has a
 * cross-field irrigation planner sorted by stage weight then driest soil, a
 * peak-window badge, per-field soil water, stress, source tariff and a refusal,
 * a stage-window block, pivot uniformity, a sensor-confidence card with an
 * "advice is an estimate" note, today's kWh and cents, and a settled per-field
 * irrigation receipt; but days left in the window are not published, there is
 * no stage sentence or closing warning, the amount slider is unbounded and not
 * stage-defaulted, the energy estimate omits pump efficiency, and there is no
 * month-to-date energy meter.
 *
 * Results (prompt_results/entity-readiness/water/irrigation-window-and-energy):
 * partially ready (Partially functional; economics not verifiable); findings 0
 * high, 1 medium, 2 low - IEW-01 the source-specific drought cut (surface
 * cutoff 0.475) does not reach feasibility or settlement, IEW-02 the energy
 * term is negligible at the published rates (well ~33c/ML, surface ~15c/ML).
 * Stage weights are corn flowering 1.5, grain fill 1.25, soybean fill 1.4,
 * emergence 0.7 and mature 0.5.
 */
const prompt = loadPrompt('plan-prompt/water-04-irrigation-window-and-energy.md');

/** Open the Water & Energy desk in the Farm Office. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Water desk')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can irrigate the most valuable field on the right day without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 (Functional) - the planner ranks fields by stage weight then driest soil, but nothing marks the most valuable pass for today and no pass can be completed from it here; the weight itself is already authoritative (corn flowering 1.5, soybean fill 1.4, emergence 0.7, mature 0.5)',
    );
    await expect(office.getByText(/peak window/i).first()).toBeVisible();
  });

  test('The crop stage and its importance are visible before the pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByRole('columnheader', { name: 'Stage', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 - the stage column shows a crop stage and a multiplier badge, but nothing explains the importance in a sentence before the pass - there is no "Flowering - water now protects the most yield" line, though irrigationWindowAdvice already returns the weight, peak flag and peak stages',
    );
    await expect(office.getByText(/protects the most yield/i)).toBeVisible();
  });

  test('The energy cost in cents is shown before every pass and posted once after.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: IEW-02 (Low) - the pass form shows no energy cost in cents before confirmation and no single posted charge after: the estimate also omits pump efficiency, understating kWh by roughly 1/0.65, and at the published 1.8/0.9 kWh/ML and 12/11c/kWh the settled energy is only ~33/15c per ML',
    );
    await expect(action.getByText(/kWh/).first()).toBeVisible();
  });

  test('The source comparison updates when the drought changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText('Engine source options · drought-adjusted'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: IEW-01 (Medium, Effective: Partial) - the source table reports a drought factor per source but no live drought state is shown that the comparison could visibly update from; selection uses the source-specific cut, while a held right is checked and settled with only the 25% well cut',
    );
    await expect(office.getByText(/below cutoff/i).first()).toBeVisible();
  });

  test('Low pivot uniformity is visible and costs yield.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Pivot panel')).toBeVisible();
    test.fail(
      true,
      'gap: stage-06 - the pivot panel shows uniformity when reported, but no yield cost is explained for low uniformity; the engine already applies the uniformity factor (>=85% is 1, else max(0.5, 0.55 + pct/200)) to delivered depth.',
    );
    await expect(office.getByText(/yield loss|costs yield/i).first()).toBeVisible();
  });

  test('Sensor advice is labelled with confidence and never presented as truth.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Sensor confidence')).toBeVisible();
    await expect(
      office.getByText(/Sensor advice is an estimate, not truth/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-06 - the honesty line is there, but no advice read carries a High/Medium/Low confidence chip or the reading age; the engine advice is a bounded seeded estimate, never hidden moisture',
    );
    await expect(
      office.getByText(/Confidence: (High|Medium|Low)/).first(),
    ).toBeVisible();
  });

  test('A failed pass explains the bound limit and the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water service')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 (Functional) - a bound-limit refusal with its next action is only printed when the engine publishes a next refusal; nothing explains which limit binds in the planner, though the engine already refuses each named limit specifically and non-destructively',
    );
    await expect(office.getByText(/next action/i).first()).toBeVisible();
  });

  test('The pass appears in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water & infrastructure records')).toBeVisible();
    test.fail(
      true,
      'gap: stage-11 - no irrigation pass entry or inbox receipt is rendered for inspection; the settled event already carries integer litres, kWh and cents once',
    );
    await expect(office.getByText(/inbox receipt/i).first()).toBeVisible();
  });

  test('A refused pass changes nothing.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 and stage-11 - no refused-pass state with unchanged cash, soil water and right volume is shown; the engine returns the state untouched and posts nothing on refusal',
    );
    await expect(action.getByText(/nothing was applied/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on a player surface; the field and source are labelled choices and ids live only in hover titles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    test.fail(
      true,
      'gap: IEW-03 (Low) - the planner prints raw field ids in mono and no id is confined to a hover title; the docs also still call two live advisory readers dead',
    );
    expect(
      await office.locator('span.font-mono[title]').count(),
      'ids live only in hover titles',
    ).toBeGreaterThan(0);
  });

  test('The amount is bounded by today\'s deliverable millimetres, unit-labelled and defaulted; a test names that the slider clamps at the limit with a visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: IEW-01 (Medium) - the millimetre field is a fixed 0-100 slider defaulted to 12, with no deliverable maximum, no suggested default marker and no clamp explanation; the deliverable capacity it should clamp against uses the well cut for every source',
    );
    await expect(action.getByText(/Apply \d+ mm instead/)).toBeVisible();
  });

  test('The dialog ends on a receipt stage with the settled numbers, announced; the deal line is on the confirm button before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage-11 - the confirm button carries no deal line before commitment and no announced receipt stage shows the settled numbers - the wizard closes into the generic form, though settlement already meters the pumped mm and posts the energy once',
    );
    await expect(action.getByText(/soil \d+% after/i)).toBeVisible();
  });

  test('Sensor advice is labelled with confidence and a verify hint; a test names that low confidence never reads as certainty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText(/walk the field before a large pass/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-06 - there is no confidence chip and no low-confidence state, so certainty is all the surface can express; the engine advice is noisy by construction and never presents itself as truth',
    );
    await expect(office.getByText(/low confidence/i).first()).toBeVisible();
  });

  test('At 360 px the planner and dialog have no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'irrigate');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the dialog buttons are shorter than the 44 px target',
    );
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog')
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets).toEqual([]);
  });
});
