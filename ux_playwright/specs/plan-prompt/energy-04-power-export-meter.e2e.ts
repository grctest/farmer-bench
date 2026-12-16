import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Power export meter - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Power Panel card "Export meter" with a
 * meter gauge, a quote, and a "Sell exported power" action once the contract
 * has settled.
 *
 * Analysis (Partially supported): the export meter is real, state-metered and
 * settled through a read-only tool, and the Water & Energy desk prints metered
 * kWh, tariff and credit with a "Settle export" button - but the 50% share,
 * the quote on the button, the receipt of kWh exported and net proceeds, the
 * lien and history states, and the outage countdown are not on any player
 * surface.
 *
 * Results (prompt_results/entity-readiness/energy/power-export-meter): overall
 * Partially functional; technical support partially functional (the meter has
 * no capital cost, so economic viability is not applicable); stages 1-6 and 8
 * fully functional with 7 and 9 partially functional; findings 0 critical, 0
 * high, 2 medium, 4 low - the export receivable is not priced into NAV
 * (EN-PE-01), nothing prompts settlement (EN-PE-02) and the quote is published
 * as payable while the grid is down (EN-PE-03).
 */
const prompt = loadPrompt('plan-prompt/energy-04-power-export-meter.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain where export money comes from without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'Energy sites settle once a year, and the export meter is the cash-out step.',
      ),
    ).toBeVisible();
    await expect(office.getByText('Export meter')).toBeVisible();
    // Results: stage 1 - the meter is financial state, never a purchasable
    // asset or a converted field.
    await expect(
      office.getByRole('button', { name: /buy.*meter|purchase.*meter/i }),
    ).toHaveCount(0);
  });

  test('The quote is visible and read-only before selling.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The meter values are text, never an input.
    await expect(office.getByRole('textbox', { name: /kWh|price/i })).toHaveCount(0);
    await expect(
      office.getByRole('spinbutton', { name: /kWh|price/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: EN-PE-03 (Low; stage 3 Fully functional for price authority) - no export quote is published at day 1: the meter block reads "Not published" and the Sell button does not carry a dollar quote; powerExportQuoteCents also publishes creditCents while the grid is down without marking it unsettleable',
    );
    await expect(
      office.getByText(/your exported power is worth/i).first(),
    ).toBeVisible();
  });

  test('Contract settlement and export are separate steps with separate receipts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'Energy sites settle once a year, and the export meter is the cash-out step.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: EN-PE-02 (Medium; stage 7 Partially functional) - neither settlement nor export is actionable at day 1, so neither receipt exists and the two steps cannot be told apart by their receipts; a positive meter has no Night caller, deadline or alert',
    );
    await expect(
      office.getByRole('button', { name: /Settle contract/ }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /Sell export/ })).toBeVisible();
  });

  test('Grid outage disables export with a plain reason.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: stage 6 Fully functional in the engine (grid-down export is refused with GRID_DOWN, meter and cash intact) but no grid-outage state or banner is published at day 1, the outage days are not in the export block, there is no export action to disable, and EN-PE-03 publishes the quote as payable anyway',
    );
    await expect(page.getByText(/grid (is )?down/i).first()).toBeVisible();
  });

  test('A duplicate sale is refused and linked to the earlier receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-PE-04 (Low; stage 4 Fully functional for once-only posting) - no export can be sold, so a duplicate can never be refused or linked to a prior receipt; ALREADY_SETTLED has no copy and no link exists, and the canonical and alias empty-meter codes differ (NO_POWER_EXPORT vs NOTHING_TO_SETTLE)',
    );
    await expect(
      page.getByText(/already sold|already settled/i).first(),
    ).toBeVisible();
  });

  test('Lien-blocked proceeds are explained, not hidden.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: stage 4 Fully functional in the engine (the lien gate covers power_export and every site id, returning SALE_REQUIRES_LIEN_RELEASE with release_lien) but no lien state, held amount or release path is published on the export card - only a generic banner can render it',
    );
    await expect(page.getByText(/lien/i).first()).toBeVisible();
  });

  test('Meter, receivable and cash survive save and year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-PE-01 (Medium; stage 9 Partially functional) - the meter has no balance at day 1, so its receivable and cash cannot be checked across a save or a year boundary; the receivable (exportMeterKwh x tariff) is priced into no NAV bucket in either basis',
    );
    await expect(page.getByText(/receivable/i).first()).toBeVisible();
  });

  test('No editable kWh or price control exists; the meter value is read-only text with its source named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The missing reading is marked and names its source, never a zero.
    await expect(
      office.getByText(
        'Not published - the market desk slice carries no metered export or digester credit.',
      ),
    ).toBeVisible();
    // Results: stage 3 Fully functional - the quote reads the state meter and
    // caller price/kWh arguments are ignored and echoed.
    await expect(office.getByRole('textbox', { name: /kWh|price/i })).toHaveCount(0);
    await expect(
      office.getByRole('spinbutton', { name: /kWh|price/i }),
    ).toHaveCount(0);
  });

  test('The quote, including any lien deduction, is visible before the sale and the receipt reconciles to it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-PE-01/EN-PE-03 (Medium/Low; stages 7-9) - no quote or lien deduction is shown, and no sale receipt exists to reconcile them: the receipt cannot build the gross/lien/net waterfall, and the receivable is worth zero at scoring',
    );
    await expect(page.getByText(/lien deduction/i).first()).toBeVisible();
  });

  test('The export receipt stays in the dialog and the meter visibly resets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-PE-02 (Medium; stage 7 Partially functional) - no export receipt and no meter reset exist because no export can be sold at day 1, and nothing prompts settlement when a balance stands',
    );
    await expect(
      page.getByText(/Back to power panel|meter resets/i).first(),
    ).toBeVisible();
  });

  test('The meter card at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('Outage, duplicate and lien states each show a plain reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-PE-03/EN-PE-04/EN-PE-05 (Low; stage 7 Partially functional) - none of the outage, duplicate or lien states is projected at day 1, so none can show a reason and a next action: the outage quote is payable, the empty-meter codes differ by name, and the status drops the export year',
    );
    await expect(page.getByText(/outage|grid (is )?down/i).first()).toBeVisible();
  });
});
