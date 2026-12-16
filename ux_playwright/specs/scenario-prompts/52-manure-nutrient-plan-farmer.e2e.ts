import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Manure and nutrient-plan farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Manure desk with a Storage card, an MMP
 * (manure management plan) card, an Application map, a Compost pile card and a
 * Deadlines strip; suggestion cards ("Annual MMP update due in 12 days");
 * journal and inbox.
 *
 * Analysis (Partially supported): the Manure desk already has Storage,
 * Compost, Land return and Compliance tabs with fill gauges, overflow warnings,
 * MMP state, fees, deadlines, penalty history, a pollution rider and a guided
 * spread wizard that previews nutrients, setbacks and winter status and lets a
 * violation be recorded deliberately; but there is no application map, no lb
 * converter, no field-need bounded rate, no P-index or construction review, no
 * deadline strip with per-item amounts, and no receipt.
 *
 * Results (prompt_results/agent-readiness-v6/manure-nutrient-plan-farmer):
 * partially functional; findings 5 medium, 2 low - the status cadence readout
 * disagrees with the Night's 30-day grace (MF-01), `apply_manure` stamps
 * `storageDrawn: true` without verifying the draw (MF-08), winter, setback and
 * incorporation rules are advisory only (MF-09), and construction review reads
 * the frozen filed capacity rather than live animal units (MF-10).
 */
const prompt = loadPrompt('scenario-prompts/52-manure-nutrient-plan-farmer.md');

/** The farm office with the Manure desk open. */
async function manureDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Manure');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the guided spread wizard from the Manure desk. */
async function spreadWizard(page: Page): Promise<Locator> {
  const office = await manureDesk(page);
  await office.getByRole('button', { name: 'Guided spread' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Storage shows fill, inflow and days to full, and an overflow warning before the charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    // The Storage tab exists and is honest about having no facility yet...
    await expect(
      office.getByRole('tabpanel', { name: 'Storage' }),
    ).toBeVisible();
    await expect(office.getByText(/No storage registered/)).toBeVisible();
    // ...but with no facility there is no fill, inflow, days-to-full or
    // overflow warning row. The report: "Storage card: fill %, capacity, days
    // to full, overflow warning" is supported only once a facility exists.
    test.fail(
      true,
      'gap: no storage facility is registered at the start, so the panel shows no fill, inflow, days-to-full or overflow warning before a spill charge',
    );
    await expect(office.getByText(/days to full/i)).toBeVisible();
  });

  test('The MMP card separates mandatory filing from the synthetic N-plan readout and states it is simulation-only.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compliance' }).click();
    // The compliance panel really does publish MMP filing state and fees...
    await expect(office.getByText(/MMP (not )?filed/)).toBeVisible();
    await expect(office.getByText('Initial filing fee')).toBeVisible();
    await expect(office.getByText('Late penalty')).toBeVisible();
    await expect(office.getByText(/Fee quote: Not published/)).toBeVisible();
    // ...but nothing separates it from the synthetic N-plan readout or says
    // the plan is simulation-only. The report: "No 'simulation only'
    // reassurance on the MMP card; a student could think a filing reaches an
    // agency."
    test.fail(
      true,
      'gap: the MMP status lives in the Compliance tab with no side-by-side synthetic N-plan card and no "simulation only - nothing is submitted to an agency" statement; MF-10 (Medium): the construction-review sweep reads the capacity stamped at the last filing, not the live effective animal units',
    );
    await expect(office.getByText(/simulation only/i)).toBeVisible();
    await expect(
      office.getByText(/greater of .*design capacity.*live herd/i),
    ).toBeVisible();
  });

  test('Every spread checks setback and winter rules and states clearly when it is a violation rather than a block.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await spreadWizard(page);
    await office.getByRole('button', { name: 'Review' }).click();
    // The wizard really does render the pre-commit gates...
    await expect(office.getByText('Pre-commit gates')).toBeVisible();
    await expect(office.getByText(/Winter status:/)).toBeVisible();
    await expect(office.getByText(/Agronomic rate cap:/)).toBeVisible();
    // ...but the setback check only runs on distances the player types, and
    // no required-versus-available comparison is made. The report: "Manual
    // distance entry with 30 m water / 90 m house rules and pass/fail; field
    // record publishes no setbacks."
    test.fail(
      true,
      'gap: setback distances are typed by the player (the field record publishes none), there is no required-versus-available setback check, and the winter rule is a single status line rather than a stated violation; MF-09 (Medium): the calibrated winter rule can return prohibited: true outside a recorded DNR variance, but the handler always proceeds and only halves efficacy and records a manure_window/manure_runoff violation',
    );
    await expect(office.getByText(/setback required/i)).toBeVisible();
    await expect(office.getByText(/allowed, but a violation/i)).toBeVisible();
  });

  test('Nutrients delivered are shown gross and available, in kg and lb.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await spreadWizard(page);
    await office.getByRole('button', { name: 'Review' }).click();
    // The amount is entered in tonnes and the wizard says the form submits
    // kilograms...
    await expect(office.getByText(/1 t = 1,000 kg/)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: 'Amount in tonnes' }),
    ).toBeVisible();
    // ...but no gross-versus-available split in kg and lb exists. The report:
    // "nutrientPreview shows N, P2O5, K2O as estimates per unit and total; no
    // available-versus-gross split."
    test.fail(
      true,
      'gap: the nutrient preview is one estimate per nutrient - there is no gross-versus-available split, no lb equivalent and no kg/lb converter',
    );
    await expect(office.getByText(/available N/i)).toBeVisible();
  });

  test('Compost can only be applied when cured, through the soil-amendment path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compost' }).click();
    await expect(
      office.getByRole('tabpanel', { name: 'Compost' }),
    ).toBeVisible();
    // The Compost tab explains how a windrow starts...
    await expect(office.getByText(/No compost windrows/)).toBeVisible();
    // ...but with no windrow there is no curing state and no
    // apply-only-when-cured control routed through the soil path.
    test.fail(
      true,
      'gap: no windrow exists to be curing, so there is no apply-only-when-cured control and no route through the soil-amendment path',
    );
    await expect(office.getByText(/ready to apply/i)).toBeVisible();
  });

  test('Late penalties show their percentage and cap in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compliance' }).click();
    // The panel does show a late-penalty money line...
    await expect(office.getByText('Late penalty')).toBeVisible();
    // ...but never the percentage and cap in words. The report: "Fee amount
    // with its cap" is only partial, and the fee quote is not published.
    test.fail(
      true,
      'gap: the late penalty is a dollar amount only - the percentage (10%) and the cap (45,000c) are never stated in words (MMP_LATE_PENALTY_PCT 0.1, MMP_LATE_PENALTY_CAP_CENTS 45,000); MF-01 (Medium): get_mmp_status quotes the anniversary with grace 0 while the Night sweep enforces with a 30-day grace',
    );
    await expect(office.getByText(/10%/)).toBeVisible();
    await expect(office.getByText(/\$450|45,000/)).toBeVisible();
  });

  test('Fields, facilities and herds are pickers; no raw id or tool name appears on the Manure desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    // The spread wizard does offer selects for the herd and storage source...
    await office.getByRole('button', { name: 'Guided spread' }).click();
    await office.getByRole('button', { name: 'Review' }).click();
    await expect(office.getByLabel('Source herd')).toBeVisible();
    await expect(office.getByLabel('Storage source')).toBeVisible();
    // ...but they print raw engine ids as their options, and the field list is
    // raw ids. The report: "Storage form asks for a facility id".
    test.fail(
      true,
      'gap: the herd and storage selects print raw engine ids as options, the field list is raw ids, and the storage form asks for a facility id - there is no facility picker with names',
    );
    await expect(
      office.getByRole('combobox', { name: /facility/i }),
    ).toBeVisible();
  });

  test('Manure kg is bounded by stock and field need with a lb converter, and defaults to the recommended rate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await spreadWizard(page);
    await office.getByRole('button', { name: 'Review' }).click();
    // The amount is a bounded tonnes input (1-500)...
    const amount = office.getByRole('spinbutton', { name: 'Amount in tonnes' });
    await expect(amount).toBeVisible();
    await expect(amount).toHaveAttribute('max', '500');
    await expect(amount).toHaveValue('10');
    // ...but it is not bounded by stock or field need, has no lb converter
    // and defaults to a flat 10 t rather than the recommended rate.
    test.fail(
      true,
      'gap: the amount is bounded 1-500 t only - not by storage stock or field nutrient need - with no lb converter, and it defaults to a flat 10 t rather than a recommended rate',
    );
    await expect(
      office.getByRole('spinbutton', { name: /pounds|lb/i }),
    ).toBeVisible();
  });

  test('The spread preview shows setback required versus available, winter-rule status and the violation banner before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await spreadWizard(page);
    await office.getByRole('button', { name: 'Review' }).click();
    // The winter status really is previewed before confirm...
    await expect(office.getByText(/Winter status:/)).toBeVisible();
    // ...but setbacks are typed by the player and no violation banner exists
    // until the plan is already blocked. The report: "a violation banner that
    // says 'allowed, but a violation - reduced efficacy and inspection risk'
    // with the deliberate opt-in separated from the confirm."
    test.fail(
      true,
      'gap: the preview has no setback required-versus-available pair and no violation banner - winter is one status line, and the "Apply anyway" opt-in appears only once the plan is already blocked',
    );
    await expect(
      office.getByText(/setback.*(required|available)/i),
    ).toBeVisible();
    await expect(office.getByText(/inspection risk/i)).toBeVisible();
  });

  test('Nutrients are shown gross and available with units, and the storage and field deltas appear on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    await expect(
      office.getByRole('tabpanel', { name: 'Storage' }),
    ).toBeVisible();
    // No spreadsheet receipt exists; the wizard ends by opening the generic
    // application form. The report: "The wizard ends by opening the generic
    // application form; the generic dialog has a receipt but no manure
    // block."
    test.fail(
      true,
      'gap: there is no spread receipt with gross/available nutrients or storage and field deltas - the wizard ends by opening the generic form, whose receipt has no manure block',
    );
    await expect(
      office.getByRole('region', { name: 'Application receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the winter-spread violation record.', async ({
    page,
  }) => {
    await startFarm(page);
    await manureDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The desk fits and scans clean, but no winter-spread violation record is
    // written or shown, so no test can name it. The report: a winter spread is
    // "allowed, but a violation" recorded in the application row
    // (`setbackBreach`), which the UI never surfaces.
    test.fail(
      true,
      'gap: no winter-spread violation record is ever written or shown - the "Apply anyway" opt-in is separated from the confirm and the recorded violation never appears on the desk',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/winter-spread violation|violation record/i),
    ).toBeVisible();
  });
});
