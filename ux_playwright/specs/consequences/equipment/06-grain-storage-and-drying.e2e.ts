import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Grain storage and drying - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Storage desk (bin and silo cards, lot
 * list), the lot card with moisture, temperature, grade and clocks, the drying
 * desk (batch planner, fuel and fee, air temperature), the aeration control,
 * the bin-safety and entry card, the inspection calendar and the market desk
 * for disposals.
 *
 * Analysis (Partially supported): the Storage desk is a real keeper's board
 * with structure health, lot passports, wet-holding and heating flags, prep
 * freshness and an alert list, but drying is a single generic action, the dryer
 * is an asset readout with no batch planner, and aeration, bin entry and
 * inspection exist only as uncurated tool-form options.
 *
 * Results (prompt_results/consequences/equipment/06-grain-storage-and-drying):
 * overall Partially functional; gates 4 PASS, 5/6/7/8/9/10 PARTIAL, 1/2/3 FAIL
 * for the unreachable dust cleanup and dryer service; findings 1 high (P6-01
 * dust-sweep cleanup unreachable), 1 medium, 4 low.
 */
const prompt = loadPrompt('consequences/equipment/06-grain-storage-and-drying.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The lot card shows the wet-holding clock and heating risk from the first wet bushel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: wet-holding hours and heating gates render only once a lot is already flagged; nothing shows the clock from the first wet bushel (report; V4 proves advanceWetHoldingClocks runs every phase and gate 6 publishes WET_HOLDING_LIMIT and SILO_HEATING)',
    );
    await expect(office.getByText(/from the first wet bushel/i).first()).toBeVisible();
  });

  test('Drying shows bushels in and out, fuel, fee and heat-damage risk before the batch runs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the dryer section shows only the asset (throughput, L/bu rate, condition, fuel) and says the batch queue is not persisted; no batch preview shows bushels in -> out, shrink, fee or heat-damage risk (report; V13/V14 prove the batch is capacity-limited, once-keyed and clears the wet clock, and P6-05 notes the plan reports litres while settlement uses gallons)',
    );
    await expect(office.getByRole('heading', { name: 'Grain dryer' })).toBeVisible();
    await expect(office.getByText(/bushels in/i).first()).toBeVisible();
  });

  test('Mixing past the spread limit is previewed and its spoilage share is recorded on both lots.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: mixing is explained after the fact by guidance; no transfer preview compares the receiving lot moisture against a spread limit and no spoilage share is written to both lots (report; V7 proves binMixingSpreadPct is priced and docked, with BIN_MOISTURE_SPREAD_LIMIT_PCT = 2)',
    );
    await expect(office.getByText(/spread limit/i).first()).toBeVisible();
  });

  test("Bin inspection due days are visible independently for `grain_bin` and `silo`, and a failed bin's spoilage step is shown.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The status chip is the published band, in words.
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(
      office.getByText(/Healthy|Watch|Heating|Failed/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: StorageStructureView carries no due day, so no inspection calendar can show grain_bin and silo independently, and no failed-bin spoilage step is itemised - only a status chip (report; V2 proves the assets are due on day 160/210 and V6 that a failed bin raises spoilage and refuses new stores)',
    );
    await expect(office.getByText(/failed bin/i).first()).toBeVisible();
  });

  test('Bin entry refusal names the reason and the authorised path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bin-safety or entry card - enter_bin is an uncurated engine action - so a refusal never names crust, oxygen or the authorised procedure (report; V17 proves performBinEntry enforces entry safety from state, but P6-01 leaves a dust-refused bin with no cleanup action)',
    );
    await expect(office.getByText(/entry not allowed/i).first()).toBeVisible();
  });

  test('Spoilage, fees, fuel and sales reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no spoilage, drying-fee, fuel or grain-sale lines settle once where the player can read them (report; gate 9 PASS for the live postings with deterministic batch once-keys, PARTIAL for the unreachable cleanup and dryer-service legs)',
    );
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('No raw structure id, tool name or JSON appears on the storage desk; a lot or bin is named in words with its id only in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Structures are named in words...
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(
      office.getByText(/Grain bin \(hopper\)|No storage structures/).first(),
    ).toBeVisible();
    // ...and the desk is free of JSON and advertised tool names.
    await plainLanguage(page);
    test.fail(
      true,
      'gap: structures are named in words, but their raw ids also print inline (row, detail and meter labels) outside any disclosure',
    );
    await expect(office.getByText(/only in a disclosure/i).first()).toBeVisible();
  });

  test('Air temperature is bounded to the 60 °C ceiling, target moisture is unit-labelled and defaulted, and an unpublished number reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no air-temperature or target-moisture input at all - DryerAssetView.airTemperatureC is projected but never rendered - so the 60 °C ceiling and the unpublished-value rule are not applied (report; V18 confirms the ceiling is a guard-only path, P6-06)',
    );
    await expect(office.getByRole('heading', { name: 'Grain dryer' })).toBeVisible();
    await expect(office.getByText(/60 °C/i).first()).toBeVisible();
  });

  test('The drying desk shows bushels in → out, fuel, fee and cash before → after before Confirm, and the batch ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no batch can be planned, so there is no bushels-in -> out, fuel, fee, round cost or cash-before -> after block and no in-dialog receipt with "Do another" (report; the fee and fuel legs are once-keyed engine-side, but P6-05 mixes litres in the plan with gallons at settlement)',
    );
    await expect(office.getByRole('heading', { name: 'Grain dryer' })).toBeVisible();
    await expect(office.getByText(/cash before/i).first()).toBeVisible();
  });

  test('The drying dialog is 360 px overflow-free and axe serious/critical clean, and the heating band is readable without colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The heating band is already words, not colour alone.
    await expect(office.getByText(/Healthy|Watch|Heating|Failed/).first()).toBeVisible();
    // The desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no drying dialog to open, so its 360 px and axe targets cannot be met; the band is readable but carries no lot ids with it',
    );
    await expect(office.getByText(/heating band/i).first()).toBeVisible();
  });
});
