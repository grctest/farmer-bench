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
      'gap: deficiency flags are a joined string with no per-flag source, age or engine timestamp - the panel states provenance is not published',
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
      'gap: there is no dose sheet - the minerals action is only in the raw manage_livestock schema, and no cost, reserve-after or Night result naming the cleared flags is shown',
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
      'gap: the panel shows copper figures but no read-only risk band with a reason before a dose, and the assess-copper dialog has no band preview',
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
      'gap: no copper toxicity event can be shown - head lost, vet cost and the 28-day withdrawal with its outlet blocks are never surfaced together',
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
      'gap: no dose sheet exists to filter lots by species, and the copper band appears only as a readout, not before a commit - a cattle-mineral dose to sheep is not explained in advance',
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
      'gap: the cap badge renders only when the gate publishes attributionCapped, which per MN-01 it does not; the panel states the cap in no words and no sale-gate consequence is shown',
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
      'gap: there is no mineral season summary - vet cost, mineral purchases and NAV effects are not grouped, and technical support is not separated from economic viability',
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
      'gap: there is no dose sheet or copper card with labelled lot rows - the mineral panel prints a recommended product id as "Use instead"',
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
      'gap: there is no dose kg field, so no bounds, unit, default, remaining kg or cost can be shown beside it',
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
      'gap: no mineral lot rows exist to be disabled with a reason, and a missing lot balance has no "not published" state - only one aggregate kg is shown',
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
      'gap: there is no mineral/copper review stage and no in-dialog receipt restating lot, kg, cost, flags, copper band and withdrawal',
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
