import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Perennial orchard / vineyard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Orchard card on the farmstead map; a
 * Block screen with Profile, Care, Yield, Sell, Exit and Season tabs; an
 * orchard calendar; suggestion cards ("The prune window closes in 5 days");
 * journal lines and inbox alerts.
 *
 * Analysis (Partially supported): the Perennial desk already has a block
 * board, per-block bearing and crop-load reads, wrap-around window alerts, a
 * vintage timeline separate from fruit lots, and prune/thin/harvest verbs; but
 * there is no profile comparison, no establishment flow with a payback
 * warning, no sell passport with a lien chip, no exit preview and no perennial
 * season reconciliation.
 *
 * Results (prompt_results/agent-readiness-v6/perennial-orchard-vineyard-farmer):
 * partially functional, boundary-limited by design; findings 1 high, 1 medium,
 * 2 low - bearing ages (apple 4, grape 3, peach 3, cherry 5) exceed the
 * one-year scored horizon so only strawberry can monetise in-window (F17-01),
 * thinning below target has no yield effect (PB-01), the establishment
 * occupancy guard omits intercrop/pasture/protected structure (PB-02), and
 * bearsWithinHorizon is off by one at the boundary (PB-03). Verified:
 * establishment posts capital once into one PERENNIAL-<fieldId> NAV structure,
 * care windows are wrap-aware and annual, sale is caller-price-free and
 * lien-guarded, and removal settles carried resale and releases the field.
 */
const prompt = loadPrompt('scenario-prompts/17-perennial-orchard-vineyard-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every profile shows years to bearing, cost, training factor and a payback-vs-season warning before establishment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no profile comparison - with no block established the hub only says to establish one, with no years-to-bearing, establishment cost, training factor or payback-beyond-season chip; results stage 1 verifies PERENNIAL_PROFILES carries apple 4, grape 3, peach 3, cherry 5 and strawberry 1 against PERENNIAL_RUN_HORIZON_YEARS = 1, with noMonetizationPath when bearingAgeYears > 1 and paybackBeyondHorizon published, and PB-03 makes bearsWithinHorizon = yearsToBearing <= 1 claim a bearing year that is outside the horizon',
    );
    await expect(office.getByText(/years to bearing/i)).toBeVisible();
    await expect(office.getByText(/training/i)).toBeVisible();
    await expect(office.getByText(/beyond this season/i)).toBeVisible();
    await expect(office.getByText(/strawberry/i).first()).toBeVisible();
  });

  test('Establishing a block changes NAV and blocks annual planting on that field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk is honest about the empty stand and still shows its board.
    await expect(office.getByText('Block board')).toBeVisible();
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: establishment is only a generic quick action - there is no crop choice, training system, capital or NAV-created preview, and the annual-planting exclusion on the field is never shown; results stage 2 verifies establishment posts equipment debit / cash credit and creates one structures[] asset PERENNIAL-<fieldId> at resale = establishment cost, and plant_field refuses a block field with PRECONDITION_FAILED BLOCK_FIELD_OCCUPIED naming remove_perennial_block, but PB-02 shows the establish guard omits live intercrop, pasture acres and protected structures that the fish-pond guard checks',
    );
    await expect(office.getByText(/annual planting/i)).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
    await expect(office.getByText(/annual planting is not allowed/i).first()).toBeVisible();
  });

  test('Prune and thin are once-per-year and window-gated, with an overdue alert.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Window alerts handle the wrap-around spans; with no block there is no
    // care stamp to gate.
    await expect(office.getByText('Window alerts')).toBeVisible();
    test.fail(
      true,
      'gap: with no block there are no prune or thin actions to gate - the Window alerts panel lists engine spans but carries no per-block care stamp or overdue care alert',
    );
    await expect(office.getByText(/already pruned|already thinned/i)).toBeVisible();
    await expect(office.getByText(/overdue/i).first()).toBeVisible();
  });

  test('Recorded yield history is visibly separate from harvested lots.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Two separate panels, from two separate projections.
    await expect(office.getByText('Vintage timeline')).toBeVisible();
    await expect(office.getByText('Fruit lots')).toBeVisible();
    test.fail(
      true,
      'gap: the vintage timeline and the fruit lots are separate panels but neither is labelled advisory history versus inventory - a recorded yield score still reads like a harvested lot',
    );
    await expect(office.getByText(/advisory/i)).toBeVisible();
    await expect(office.getByText(/inventory/i).first()).toBeVisible();
  });

  test('A juvenile block cannot be harvested and states when it will bear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no juvenile block exists to refuse a harvest, and the hub names no first-harvest year - the disabled Harvest reason hardcodes "year 4 or later" instead of the crop profile; results stage 4 verifies harvest refuses a juvenile block with NOT_BEARING, and the engine first bears in establishedYearIndex + bearingAgeYears - 1 (apple year 3, grape/peach year 2, cherry year 4 from year 0)',
    );
    await expect(office.getByText(/first harvest/i)).toBeVisible();
    await expect(office.getByText(/year \d/i).first()).toBeVisible();
    await expect(office.getByText(/juvenile/i).first()).toBeVisible();
  });

  test('Selling enforces the lien gate and shows the settled price when a caller price is rejected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fruit lots')).toBeVisible();
    test.fail(
      true,
      'gap: the fruit lot shows a product id, quantity and value only - there is no sell passport with a lien chip, settled grade price or caller-price rejection path; results stage 5 verifies sell_perennial_fruit is the only lawful outlet, reads no caller price, is lien-guarded (SALE_REQUIRES_LIEN_RELEASE), refuses a sample grade with QUALITY_REFUSED and offers only a paid 2,500 c disposal, and settles the lot in full on an instant-sale basis',
    );
    await expect(office.getByText(/settled price/i)).toBeVisible();
    await expect(office.getByText(/lien/i).first()).toBeVisible();
    await expect(office.getByText(/disposal|2,500/i).first()).toBeVisible();
  });

  test('Removing a block releases the field, posts salvage and leaves no residual NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: remove_perennial_block is a registry tool with no Exit panel - no salvage estimate, field release summary or "NAV that will disappear" line is rendered; results stage 6 verifies removal settles salvage at the carried structure resale (basis structure-resale), zeroes it after a same-year harvest, removes the structure so no residual NAV remains, releases the field with a history row, and refuses a pledged structure with SALE_REQUIRES_LIEN_RELEASE naming pay_off_lien',
    );
    await expect(office.getByText(/salvage/i)).toBeVisible();
    await expect(office.getByText(/residual NAV/i)).toBeVisible();
    await expect(office.getByText(/lien release|same year/i).first()).toBeVisible();
  });

  test('The season view separates cash from both NAV bases.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no season view and shows no NAV basis at all (a NAV/resale line appears only when a record field happens to match), so cash cannot be compared against both NAV bases',
    );
    await expect(office.getByText(/NAV basis|NAV bases/i)).toBeVisible();
  });

  test('No raw tool name, JSON or block/lot id appears on a player surface; field and block pickers show human names with acres and bearing year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: block ids print in monospace and the phenology strip repeats them, while the Quick actions only offer tools - there is no field or block picker showing a human name with acres and bearing year',
    );
    await plainLanguage(page);
    await expect(office.getByRole('combobox', { name: /block/i })).toBeVisible();
  });

  test('Yield score, crop load and sale quantity are bounded, unit-labelled and defaulted; the weight/price figures distinguish measured from estimated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no yield-score, crop-load or sale-quantity control exists without a block, and no weight or price figure is marked measured versus estimated; results stage 4 verifies record_block_yield is advisory and refuses a non-finite or out-of-0..1 score with PRECONDITION_FAILED, while thin persists cropLoadPct 0..100 but PB-01 shows a crop load below target has no yield effect (only overload is penalised)',
    );
    await expect(office.getByText(/crop load/i)).toBeVisible();
    await expect(office.getByText(/estimated/i).first()).toBeVisible();
    await expect(office.getByText(/0\.\.1|0 to 1|0-100/i).first()).toBeVisible();
  });

  test('The establish and sell dialogs show current state (years to bearing, lien) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no establish or sell dialog for perennials - years to bearing and lien state never sit beside a choice and no deal block precedes confirmation',
    );
    await expect(office.getByText(/deal before/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt, and the Block screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block board')).toBeVisible();
    // The Perennial desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no Block screen with its own tabs and no perennial action receipt - the desk only has stacked panels',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });

  test('A test names the behaviour: a juvenile block refusing harvest with the bearing year, and the lien gate blocking a sale with its release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no juvenile block and no fruit lot exist, so neither the bearing-year harvest refusal nor the lien release path can be named',
    );
    await expect(office.getByText(/release path/i)).toBeVisible();
  });
});
