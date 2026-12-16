import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Mineral-and-copper-safety farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Minerals card; the
 * copper-risk card; the withdrawal chip on the sale ticket; the condition
 * trend; the season summary.
 *
 * Analysis (Partially supported): the herd page's Mineral safety panel is a
 * real engine projection with the copper band, dose, toxic threshold, margin,
 * inventory kg, daily need, withdrawal chip and the sale-gate code, and copper
 * assessment is a catalogued read-only verb, but there is no dose sheet, no
 * mineral lot picker, no cost preview, no flag source or age, and the
 * mineral-dosing verb itself is unreachable from Guided Farm.
 *
 * Results (prompt_results/agent-readiness-v6/mineral-copper-safety-farmer):
 * partially functional; findings 0 high, 1 medium, 1 low - capped copper
 * attribution is disclosed but the documented group withdrawal is not applied
 * (F1), and the daily-need rate is divided by a magic 4 instead of
 * PHASES_PER_DAY (F2); MN-01 is partially resolved (the gate now publishes
 * attributionCapped/attributionCapHead).
 */
const prompt = loadPrompt('scenario-prompts/75-mineral-copper-safety-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page on the Health tab. */
async function healthTab(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: 'Health' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Deficiency flags show their source and age, and change only with an engine timestamp.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    const panel = office.getByRole('region', { name: 'Mineral safety' });
    await expect(panel).toBeVisible();
    // The panel is honest that per-flag provenance is not published.
    await expect(panel.getByText('Flag source and age')).toBeVisible();
    await expect(
      panel.getByText(/publishes flags without per-flag provenance/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2/3 derive flags from state (minerals low when cover < 2 days, low condition < 2.5, poor health < 60) and ignore caller flags, but they are a joined string with no per-flag source, age or engine timestamp - the panel states provenance is not published',
    );
    await expect(panel.getByText(/since day|source ·/i)).toBeVisible();
  });

  test('A mineral dose shows lot, kg and cost, and the Night result says which flags cleared.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    const panel = office.getByRole('region', { name: 'Mineral safety' });
    await expect(panel).toBeVisible();
    // The panel is explicitly read-only: no mineral lot is consumed here.
    await expect(panel.getByText(/no mineral lot is consumed here/i)).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 debits the chosen lot, accepts only mineral-mix or sheep-mineral in kg, ignores a caller clearDeficiencies list and clears one oldest flag per dose on the Night tick, but there is no dose sheet - the action is only in the raw manage_livestock schema, and no cost, reserve-after or Night result naming the cleared flags is shown',
    );
    await expect(panel.getByRole('button', { name: /dose/i })).toBeVisible();
  });

  test('Copper risk is shown read-only before any dose, with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    const panel = office.getByRole('region', { name: 'Mineral safety' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/Read-only engine projection/)).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 confirms assess_copper_risk is a read-only dry run (mutatesState: false, provisional: true) with an engine band, but the panel shows copper figures only and no risk band with a reason before a dose; the assess-copper dialog has no band preview',
    );
    await expect(panel.getByText(/copper risk/i)).toBeVisible();
    await expect(panel.getByText(/Caution|Toxic|Safe/).first()).toBeVisible();
  });

  test('A toxic dose shows head lost, vet cost and the 28-day withdrawal, and the withdrawal blocks every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - the engine books a 28-day (112-tick) withdrawal on a sheep x mineral-mix dose, but above the 100-head cap individual detail leaves the uncapped head unstamped (COHORT_MIXED_WITHDRAWAL) while herd detail blocks all, and no UI shows head lost, vet cost and the withdrawal with its outlet blocks together',
    );
    await expect(office.getByText(/28.day withdrawal/i).first()).toBeVisible();
    await expect(office.getByText(/head lost/i).first()).toBeVisible();
  });

  test('A species/product mismatch is prevented or explained before it is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    await expect(office.getByRole('region', { name: 'Species header' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 triggers poisoning only for sheep dosed with mineral-mix, but no dose sheet exists to filter lots by species, and the copper band appears only as a readout, not before a commit - the mismatch is not explained in advance',
    );
    await expect(office.getByText(/copper-sensitive|species mismatch/i).first()).toBeVisible();
  });

  test('The 100-head attribution cap is stated where it applies, with its sale-gate consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    const panel = office.getByRole('region', { name: 'Mineral safety' });
    await expect(panel).toBeVisible();
    test.fail(
      true,
      'gap: F1/MN-01 (Medium, partially resolved) - the gate now publishes attributionCapped/attributionCapHead, but the disclosed group withdrawal is not applied to the uncapped head, and the panel states the 100-head cap in no words and shows no sale-gate consequence',
    );
    await expect(panel.getByText(/attribution/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 leaves economic viability not established (no 365-day run; mineral-mix 200 c/kg, sheep-mineral 240 c/kg), and there is no mineral season summary - vet cost, mineral purchases and NAV effects are not grouped, and technical support is not separated from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the dose sheet or copper card; lots are chosen from labelled rows.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no dose sheet or copper card with labelled lot rows - the mineral panel prints a recommended product id as "Use instead", so a product id is the only label',
    );
    await expect(
      office.getByRole('radio', { name: /mineral-mix/i }),
    ).toBeVisible();
  });

  test('Dose kg is bounded by the lot and species rule, unit-labelled and defaulted, with the remaining kg and the cost beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Low) - there is no dose kg field, so no bounds, unit, default (the 0.02 kg/head/day daily need), remaining kg or cost can be shown beside it, and the Night tick divides the daily need by a magic 4 instead of PHASES_PER_DAY',
    );
    await expect(
      office.getByRole('spinbutton', { name: /kg/i }),
    ).toBeVisible();
  });

  test('An incompatible lot is disabled with its reason, and a missing balance reads "not published", never 0 kg.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    test.fail(
      true,
      'gap: no mineral lot rows exist to be disabled with a reason, and a missing lot balance has no "not published" state - only one aggregate kg is shown; a caller quantity above the lot returns VALIDATION_ERROR with availableKg',
    );
    await expect(office.getByText(/balance not published/i)).toBeVisible();
  });

  test('The review shows lot, kg, cost, flags, the copper band and any possible withdrawal before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no mineral/copper review stage and no in-dialog receipt (seal, lot, kg, cost, flags cleared or still low, copper outcome, withdrawal end day)',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px both cards have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the Minerals card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await healthTab(page);
    await expect(office.getByRole('region', { name: 'Mineral safety' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no dose sheet or copper card to measure at 360 px, axe-scan, or close with Escape back to a Minerals card',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await office.getByRole('button', { name: /mineral/i }).first().click();
  });
});
