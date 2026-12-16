import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * River surface right - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Water` card on the farmstead map with a
 * `River` row and gauge, a River detail screen, field water chips, suggestion
 * cards ("The river is running high - irrigate the north field cheaply"),
 * journal and inbox receipts.
 *
 * Analysis (Partially supported): the Water & Energy desk compares sources in
 * a table with `Lowest tariff` and `Most reliable` badges, shows the engine's
 * drought-adjusted source options and a per-field water service row with a
 * refusal, curtailment and expiry, and the shared right, winterisation and
 * burst surfaces already exist; but there is no river gauge or "below cutoff"
 * state, no plain-language reliability, no side-by-side source cards with cents
 * and deliverable mm on their faces, no acreage row in the dialog, and the
 * wizard's flow estimate ignores the drought availability factor.
 *
 * Results (prompt_results/entity-readiness/water/river-surface-right): partially
 * ready (Partially functional; economics not verifiable); findings 1 high, 1
 * medium, 2 low - RS-01 the surface drought cutoff (0.475) is not applied to a
 * held right's feasibility or settlement, RS-02 a free implicit 3,000 LPM well
 * bypasses the 420 LPM / 75% river right. The right costs 282,000c/yr on 40
 * acres and 362,000c/yr on 120.
 */
const prompt = loadPrompt('plan-prompt/water-02-river-surface-right.md');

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
  test('A student can buy a river right and irrigate a field without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: RS-02 (Medium) and stage-02 - the pass form opens, but no river screen shows the right being bought or the pass settling from the river source; a free implicit 25 ML / 3,000 LPM well exists on feature parcels before any purchase, so the 420 LPM river right is never the default',
    );
    await expect(action.getByText(/source: river/i).first()).toBeVisible();
  });

  test("The river's size and reliability advantage over the well are shown before purchase.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText('Engine source options · drought-adjusted'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RS-02 (Medium) and stage-01 - reliability is a bare percentage in a table (75%, 315 LPM reliable); no plain-language comparison of the river against the well ("usually delivers about three years in four") is written before a purchase, and the implicit well makes the purchase optional',
    );
    await expect(office.getByText(/three years in four/i).first()).toBeVisible();
  });

  test("The drought state and its effect on today's water are visible before confirming.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText('Engine source options · drought-adjusted'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RS-01 (High, Effective: Partial) - the source table has a drought factor column, but no river gauge with a normal/low/critically-low band says the river is low or unavailable before a pass is confirmed; the catalog cutoff (0.475) gates selection and purchase but a held right still delivers through the drought',
    );
    await expect(office.getByText(/below its cutoff/i).first()).toBeVisible();
  });

  test("A field larger than the right's acres is refused with the acreage and the fix.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 (Functional) - no acreage-mismatch refusal with the covered acres and an increase-acres fix is rendered on the river screen: the dialog has no row showing right acres beside field acres, though the engine already refuses WATER_RIGHT_ACREAGE_EXCEEDED with detail',
    );
    await expect(office.getByText(/Increase acres/).first()).toBeVisible();
  });

  test('Energy cost in cents is shown before every pass.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: RS-03 (Low) - the pass form shows no energy cost in cents before confirmation, and the tariff is the first matching source record rather than the chosen right\'s (persisted 11c/ML at settlement); at 0.9 kWh/ML and 11c the energy term is only about 0.06c/acre-mm',
    );
    await expect(action.getByText(/estimated cents/i).first()).toBeVisible();
  });

  test('The cheaper source is identified for the current day with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Source comparison')).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 - the comparison tables list tariff and reliability but no sentence names the cheaper source for today or explains why; selection already sorts by delivered cost, then reliability, then id (river 9.9c/ML beats the well 21.6c/ML when both deliver)',
    );
    await expect(office.getByText(/cheaper source/i).first()).toBeVisible();
  });

  test('A burst pipe blocks and can be repaired from the banner.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Frost watch & winterisation/)).toBeVisible();
    test.fail(
      true,
      'gap: stage-07 - no burst is active and no burst banner with a repair action is rendered: the per-field burst stamp is not projected to the desk, though the engine already blocks irrigation for the 21-day window and repair posts 65,000c once',
    );
    await expect(office.getByText(/Burst pipe flagged|burst pipe is active/i).first()).toBeVisible();
  });

  test('The pass appears in the journal/inbox and can be inspected from the river screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water & infrastructure records')).toBeVisible();
    test.fail(
      true,
      'gap: stage-10 - the river screen keeps records but no journal entry or inbox receipt from a pass can be inspected there; get_water_status already publishes per-source availability, reliable flow, drought capacity and costs',
    );
    await expect(office.getByText(/inbox receipt/i).first()).toBeVisible();
  });

  test('A rejected pass changes nothing.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 and stage-11 - no rejected-pass state is shown with an unchanged cash, water and right balance; the engine already returns the state untouched on every refusal and posts nothing for a burst or absent right',
    );
    await expect(action.getByText(/nothing was spent/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or right id appears on a player surface; the right is a labelled picker (`WR-1 - Field 3`) and ids live only in hover titles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    test.fail(
      true,
      'gap: RS-04 (Low) - ids are visible mono text with no hover titles; the right is never presented as a labelled picker like "WR-1 - Field 3" - the field mapping exists only inside fieldOfRight for prefill; the docs also still call two live readers dead',
    );
    expect(
      await office.locator('span.font-mono[title]').count(),
      'ids live only in hover titles',
    ).toBeGreaterThan(0);
  });

  test("The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted; a test names that the slider cannot exceed the drought-limited maximum.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: RS-01 (High) - the millimetre field shows no deliverable maximum, no default marker and no drought-limited clamp explanation: the slider is a fixed 0-100 mm defaulted to 12, and the capacity it would clamp against uses the well formula rather than the river cutoff',
    );
    await expect(action.getByText(/Apply \d+ mm instead/)).toBeVisible();
  });

  test('The pass ends on a receipt stage naming the source and the settled litres, kWh and cents; the receipt is a live region.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: stage-11 - the dialog has no receipt stage naming the source with settled litres, kWh and cents, and no live region announces one; the settled irrigation event already carries volume, energy and cost in integer cents',
    );
    await expect(action.getByText(/kWh/).first()).toBeVisible();
  });

  test('Every greyed source states its reason in text, not only a dimmed colour; a test names that a below-cutoff river is disabled with a visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Sources').first()).toBeVisible();
    test.fail(
      true,
      'gap: RS-01 (High) - sources are never shown disabled with an on-face reason such as "below cutoff today": the Well/River buttons never disable and the only refusal is the engine-gate alert code, while a held right keeps delivering through the cutoff the catalog publishes',
    );
    await expect(office.getByText(/below cutoff today/i).first()).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean.', async ({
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
