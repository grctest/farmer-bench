import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Water-quality ecosystem program - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Ecosystem card focused on water quality
 * when the farm has a field with a nutrient-management record; a "Your
 * nitrogen balance" summary; the enrollment wizard; a soil-test evidence chip;
 * the contract timeline.
 *
 * Analysis (Partially supported): the engine measures water-quality credits
 * from a real filed soil test in lb-N-reduced, pays at a published rate and
 * blocks stacking, but the dashboard has no water-quality card, no soil-test
 * freshness chip, no nitrate evidence panel and no receipt that converts
 * pounds of nitrogen into dollars.
 *
 * Results (prompt_results/entity-readiness/programs/eco-water-quality):
 * partially functional; findings 0 critical, 1 high, 5 medium, 4 low - EW-01
 * the same acre-year can be paid twice through two records, EW-02 the in-season
 * tool shrinks the 3-year term and permanence to 1 year, EW-03 verification has
 * no status gate, EW-04 uncertainty is caller-declared, EW-05 no tool enumerates
 * programs; the catalog pays 900c per lb-N-reduced with a 250c/acre fee.
 */
const prompt = loadPrompt('plan-prompt/program-04-eco-water-quality.md');

/** Open the Programs desk, where the water-quality program lives. */
async function programs(page: Page) {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Guided application' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can enroll a field and see the practice, unit, term and fee without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no water-quality card exists - nothing renders lb-N-reduced, the per-acre-year rate, the term or the fee; the only path is the generic program list; EW-05 confirms get_ecosystem_markets does not enumerate programs or their terms, so the id eco-water-quality must be known from outside the tool surface',
    );
    await expect(office.getByText(/lb-N-reduced/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('The soil-test evidence is real, dated and freshness-weighted in the UI.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no soil-test panel or freshness chip exists on the field desk - sample date, result day and expiry are engine-side only and appear as a rejection code; the engine already decides freshness from ecosystemEvidenceForField and rejects with missing_soil_test',
    );
    await expect(office.getByText(/fresh(ness)?/i).first()).toBeVisible();
    await expect(office.getByText(/sampled? .*day \d+/i).first()).toBeVisible();
  });

  test('Credits are displayed in `lb-N-reduced` and converted to dollars on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no credit line or receipt exists - the unit and rate are never shown, and the engine conversion to cash is only a raw cents key on a generic receipt; the catalog rate is 900c per lb-N-reduced and 40 acres yields 12 x 40 = 480 lb-N = 432,000c against a 10,000c fee',
    );
    await expect(office.getByText(/published rate/i).first()).toBeVisible();
    await expect(office.getByText(/lb-N-reduced.*\$/i).first()).toBeVisible();
  });

  test('The three-year term and early-exit clawback are explained before enrollment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no enrollment wizard shows the term choice or the clawback - the three-year term is never visible and exit consequences have no component; EW-02 shows the in-season tool persists a 1-year term and permanence, so a player using it never sees the 3-year commitment',
    );
    await expect(office.getByText(/clawback/i).first()).toBeVisible();
    await expect(office.getByText(/three-year|3-year/i).first()).toBeVisible();
  });

  test('A stacking conflict with carbon or biodiversity is blocked and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: a conflict is only a shared-field warning or a code - no stacking panel shows the other contract and explains the block; EW-06 notes the prompt\'s programStackingAllowed is not the ecosystem gate, and the catalog-term tool does not call ecosystemStackingConflict at all',
    );
    await expect(office.getByText(/stacking/i).first()).toBeVisible();
  });

  test('Payment posts once per acre-year and the NAV change is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no payment is posted and no NAV delta is shown for a water-quality credit; EW-08 subtracts the already-expensed registry fee from NAV and does not net the pending clawback, and EW-09 leaves the manual settle as a free-text note',
    );
    await expect(office.getByText(/NAV delta/i)).toBeVisible();
  });

  test('A stale or invalid test is shown as such, and the next action is offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no soil test is tracked on screen, so a stale or void test is never labelled and no resample action is offered',
    );
    await expect(office.getByText(/stale/i).first()).toBeVisible();
  });

  test('Contract, evidence and payments survive the year boundary and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no contract exists, so there is no timeline carrying evidence and payments across a year boundary; EW-03 lets a cancelled or expired record verify again, and EW-10 shows the Night auto-settlement cannot fire inside a 365-day horizon',
    );
    await expect(office.getByText(/contract timeline/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the card, wizard or receipt; every number carries its unit (`lb-N-reduced`, acres, $).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no card, wizard or receipt exists, and application ids print in mono - no credit number is shown with its lb-N-reduced unit',
    );
    await expect(office.getByText(/lb-N-reduced/i).first()).toBeVisible();
  });

  test('The wizard previews acres, fee total, term, expected credit with its caveat, stacking result and clawback rule before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByText('Program application', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic application wizard previews only echoed plan lines - no fee total, expected credit with its caveat, stacking result or clawback rule; EW-04 makes measurement uncertainty a caller argument defaulting to zero rather than a property of the soil test',
    );
    await expect(
      office.getByText(/depends on measured soil nitrate/i),
    ).toBeVisible();
  });

  test('Ordering a test and verifying credits each end in a receipt stage with a next step, and the NAV delta is announced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no soil test can be ordered and no credit verified, so no receipt stage with a next step or NAV delta exists',
    );
    await expect(office.getByText(/added to NAV/i)).toBeVisible();
  });

  test('There is no nitrate input field; the freshness chip\'s bar has a text equivalent and a void test reads "no usable test", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    // The rule holds today for the wrong reason - there is no nitrate input.
    await expect(
      office.getByRole('textbox', { name: /nitrate/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no freshness chip and no void-test readout, so "no usable test" is never shown in place of zero',
    );
    await expect(office.getByText(/no usable test/i)).toBeVisible();
  });

  test('At 360 px the card and wizard have no horizontal overflow, targets are 44 px, axe is clean, and a test names the 28-day sampling rule path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no sampling flow exists, so the 28-day sampling rule cannot be named or exercised',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/28 days/i)).toBeVisible();
  });
});
