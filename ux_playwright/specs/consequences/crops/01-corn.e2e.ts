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
 * Consequence audit: corn - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk corn field page (stage ribbon
 * V6-VT-R1-R6, stand, moisture, N, weed pressure), the planting-window card
 * with frost risk, the tassel stress card, the harvest drydown card, the grain
 * bin page with moisture and heat, and the sale gate at every buyer.
 *
 * Analysis (Partially supported): the Crop desk already carries stress and risk
 * chips, stand and replant, rotation history, harvest readiness with labelled
 * moisture, bins, alert-based loss explanations, a variety table and a labelled
 * sale estimate, but the planting-window card, stage ribbon, tassel-stress card,
 * harvest-window card and bin heat/aeration controls that carry the prompt's
 * causal story are missing, and several published readings are unread.
 *
 * Results (prompt_results/consequences/crops/01-corn): overall Partially
 * functional; findings 0 critical, 1 high, 4 medium, 1 low - unharvested-corn
 * carryover is never priced (C-01), there is no harvest-window gate (C-02),
 * terminate_crop clears an unharvested stand at no cost (C-03) and the
 * continuous-corn penalty can be dodged by not harvesting (C-04).
 */
const prompt = loadPrompt('consequences/crops/01-corn.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the catalog Plant dialog for one crop and return it. */
async function plantDialog(page: Page, crop: string): Promise<Locator> {
  const office = await cropsDesk(page);
  await office.getByRole('button', { name: `Plant ${crop}` }).click();
  const action = page.getByRole('dialog').last();
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A late planting shows frost risk and the date factor before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Corn (field)');
    // The field and the crop are real pickers, and seed units are bounded.
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByRole('combobox', { name: 'Crop' })).toBeVisible();
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: C-02/C-05 - the plant form has no date control at all: no frost band and no date factor before commit; the calibrated window prices late tiers at 0.5%/day (131-140) and 1.5%/day (141+) but early planting is unpriced, and the tiers are only counted on the Needs-you board',
    );
    await expect(action.getByLabel(/plant date/i)).toBeVisible();
    await expect(action.getByText(/frost/i)).toBeVisible();
    await expect(action.getByText(/date factor/i)).toBeVisible();
    // Calibrated tiers: 0.5%/day late 131-140, 1.5%/day from 141.
    await expect(action.getByText(/0\.5%\/day|1\.5%\/day/).first()).toBeVisible();
  });

  test('Water and N stress at tassel are visible before yield is lost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The field card publishes soil water against capacity and N gauges.
    await expect(office.getByText('Soil water', { exact: false }).first()).toBeVisible();
    await expect(office.getByText('NUTRIENT GAUGES')).toBeVisible();
    await expect(office.getByText('NUTRIENT CHECK')).toBeVisible();
    test.fail(
      true,
      'gap: there is no R1/tassel card, no Ky diagnostic and no 30 °C heat note; water and N are generic field chips, not flowering-stage stress. The engine already carries Ky 1.3 overall and 1.5 at VT_R1 (verification #9)',
    );
    await expect(office.getByRole('region', { name: /tassel/i })).toBeVisible();
    await expect(office.getByText(/Ky/)).toBeVisible();
    // The engine carries Ky 1.3 overall and 1.5 at VT_R1.
    await expect(office.getByText(/1\.5/).first()).toBeVisible();
    await expect(office.getByText(/30 °C|heat note/i)).toBeVisible();
  });

  test('A wet lot shows moisture, heat and spoilage before the sale, not only after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The bin strip lists storage lots with their published moisture state.
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    await expect(office.getByText('L-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: C-01 - the bin strip shows no mycotoxin risk index and no spoilage to date, has no heat trend, and offers no Dry or Aerate controls; a missing moisture renders nothing instead of "not measured", and unharvested carryover is never priced',
    );
    await expect(office.getByText(/mycotoxin/i).first()).toBeVisible();
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
    await expect(office.getByRole('button', { name: /Aerate/i })).toBeVisible();
  });

  test('Every outlet consumes the same grade, moisture and mycotoxin truth.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The desk already labels the harvest moisture state and its bands.
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    await expect(office.getByText('Not ready')).toBeVisible();
    test.fail(
      true,
      'gap: the grain sale gate has no mycotoxin row and no per-outlet view; contract, PHI, traceability, moisture, sample grade and buyer test are built engine-side but not shown together, even though settledLotPriceCents is the one pricing authority (verification #12)',
    );
    await expect(office.getByRole('region', { name: /sale gate|outlets/i })).toBeVisible();
    await expect(office.getByText(/mycotoxin/i).first()).toBeVisible();
  });

  test('A recovery is charged once and leaves residual damage on the record.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // Amendments are real, priced inputs with an active/expired record.
    await expect(office.getByText('AMENDMENTS')).toBeVisible();
    await expect(office.getByRole('button', { name: 'Apply' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-03 - no recovery record reconciles a single charge against residual field damage: terminate_crop clears an unharvested stand with no charge, history row or writedown, and the amendment list has no residual field on the record',
    );
    await expect(office.getByText(/residual damage/i)).toBeVisible();
  });

  test('Weed seedbank, compaction and the continuous-corn penalty survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // Rotation history is a real, if current-run, table.
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    test.fail(
      true,
      'gap: C-01/C-04 - rotation history is current-run only; the weed seedbank is a hidden raw value, unharvested corn never carries over into the fitness of the next crop, and the continuous-corn penalty (5/10/15% at 2/3/4+ seasons) can be dodged by not harvesting',
    );
    await expect(office.getByText(/year boundary/i)).toBeVisible();
    await expect(office.getByText(/weed seedbank/i).first()).toBeVisible();
  });

  test('Hybrid, field, header, lot and outlet are pickers; no seed SKU, lot id or outlet id is typed or shown as a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Corn (field)');
    // The field and crop are pickers today.
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByRole('combobox', { name: 'Crop' })).toBeVisible();
    // The variety is a free-text box and the machine labels carry raw ids.
    await action.getByText('More options (4)').click();
    await expect(action.getByRole('textbox', { name: 'Variety' })).toBeVisible();
    test.fail(
      true,
      'gap: no hybrid picker exists - variety is a free-text input, and machine options print raw ids like (planter_8row); seed lots on the desk are labelled by SKU (seed-corn)',
    );
    await expect(action.getByRole('combobox', { name: /hybrid|variety/i })).toBeVisible();
  });

  test('Plant date is bounded to the window with the optimum marked and the date factor shown before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Corn (field)');
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: C-02 - the plant form has no date field, so there is no bounded date, no Apr 25-May 20 optimum marker and no date factor; the window only appears in the season wizard and the harvest window (Sep 20-Nov 10) is a warning rather than a gate',
    );
    const date = action.getByLabel(/plant date/i);
    await expect(date).toBeVisible();
    await expect(date).toHaveAttribute('min', /.+/);
    await expect(date).toHaveAttribute('max', /.+/);
    await expect(action.getByText(/optimum/i)).toBeVisible();
  });

  test('Drying target moisture is bounded and defaults to the safe-storage line; the drying receipt shows the points removed and the shrink.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: there is no drying control and no drying receipt - bins have no Dry action, target-moisture default or shrink line; the delay penalty after maturity (0.3%/day plus the shatter curve, verification #5) is also unshown',
    );
    await expect(
      office.getByRole('spinbutton', { name: /target moisture/i }),
    ).toBeVisible();
    await expect(office.getByText(/points removed/i)).toBeVisible();
    await expect(office.getByText(/shrink/i).first()).toBeVisible();
  });

  test('The sale preview shows bushels, price, moisture discount, dockage and cash after; estimates are labelled and settled values stamped.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: the Crops desk has no sale preview with bushels, price, moisture discount, dockage and cash after, and no settled stamp exists anywhere; the estimate ladder is shown without the settlement that replaces it',
    );
    await expect(office.getByText(/bushels/i).first()).toBeVisible();
    await expect(office.getByText(/dockage/i)).toBeVisible();
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('The field page and bin table at 360 px have no horizontal overflow; axe is serious/critical clean with the planting and sale dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await office.getByRole('button', { name: 'Plant Corn (field)' }).click();
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no corn sale dialog on the Crops desk to open; only the generic plant form exists',
    );
    await expect(page.getByRole('dialog', { name: /sale/i })).toBeVisible();
  });
});
