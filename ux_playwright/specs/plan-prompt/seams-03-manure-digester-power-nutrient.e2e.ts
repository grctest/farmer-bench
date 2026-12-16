import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Manure digester, power and nutrient chain - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Digester card in Holdings → Energy (locked
 * with the herd requirement until reachable); a feedstock gauge; the annual
 * settlement calendar; a Digestate lot card in Inventory; a "Spread digestate"
 * action on eligible fields; a Power export card with a lien badge.
 *
 * Analysis (Partially supported): the engine already enforces the herd gate,
 * the one-digester rule, the once-a-year biogas settlement that mints one
 * digestate lot, digestate application through the soil path and a lien block
 * on power export, but the dashboard shows only a generic `Build a digester`
 * action, a single digester-revenue line in the water desk's export meter and a
 * glossary entry for digestate: there is no digester card, no herd gauge, no
 * digestate lot identity, no spread dialog, no chain checklist and no lien
 * badge on the power card.
 *
 * Results (prompt_results/entity-readiness/seams/manure-digester-power-nutrient):
 * partially ready (Partially functional); findings 2 high, 1 medium, 5 low -
 * F1 the settlement once key follows the asset lifecycle (retire + rebuild pays
 * twice in one year and duplicates the lot id), F2 digestate credits nitrogen
 * only with a kg/ha rate that grows with field size, F3 the spread is an ungated
 * field mutation.
 */
const prompt = loadPrompt('plan-prompt/seams-03-manure-digester-power-nutrient.md');

/** Open a tool from the "All farm tools" index, searched by its tool name. */
async function openTool(page: Page, needle: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill(needle);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

/** Open the digester build, run it, and return the refusal receipt dialog. */
async function runDigesterBuild(page: Page): Promise<Locator> {
  const action = await openTool(page, 'build_digester');
  await action.getByRole('button', { name: 'Review' }).click();
  await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
  // The engine refuses on the herd gate and the receipt states the code.
  await expect(action.getByText('That did not go through')).toBeVisible();
  return action;
}

/** Open the Water & Energy desk, where the digester and power cards live. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Energy & export')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build a digester, see the annual payment and spread digestate without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await expect(action.getByText(/Required head/i)).toBeVisible();
    await action.getByRole('button', { name: 'Done' }).click();
    const office = await openDesk(page);
    await expect(office.getByText(/settle once a year/)).toBeVisible();
    test.fail(
      true,
      'gap: F5 (Low) - the build is refused on the herd gate (100 head minimum) and no digester exists, so there is no 1,000,000c flat annual biogas payment to see and no digestate lot to spread; get_enterprise_status names buy_livestock as the enabler even when gateMet is true, and the manure desk never mentions a digester',
    );
    await expect(office.getByText(/annual biogas/i).first()).toBeVisible();
    await expect(office.getByText(/digestate/i).first()).toBeVisible();
  });

  test('The herd minimum is shown before the build and the gap is actionable.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await expect(action.getByText(/Required head\s*100/i)).toBeVisible();
    await expect(action.getByText(/Current head\s*\d+/i)).toBeVisible();
    test.fail(
      true,
      'gap: F5 (Low) - the minimum and current head only appear after a refused build: the shortfall is never stated as a number and no link to the herd action is offered, while the status tool claims buy_livestock is the enabler even when the gate is met',
    );
    await expect(action.getByText(/\d+ short/i).first()).toBeVisible();
    await expect(
      action.getByRole('button', { name: /grow your herd|buy livestock/i }),
    ).toBeVisible();
  });

  test('Only one digester can exist and capital is charged once.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await expect(action.getByText(/Code: SCALE_NOT_MET/)).toBeVisible();
    test.fail(
      true,
      'gap: F8 (Low) - no digester is ever built, so the one-per-farm rule and the single capital charge (2,000,000c, plus a 200,000c decommission payable) have no surface; the build result advertises navDeltaCents 0 while immediate NAV falls 1,000,000c, so the refusal names no honest capital line',
    );
    await expect(action.getByText(/capital/i).first()).toBeVisible();
    await expect(action.getByText(/one digester per farm/i)).toBeVisible();
  });

  test('The biogas payment posts once per year and a second settlement is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/settle once a year/)).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High, Durable: Partial) - no digester exists, so no biogas settlement runs and no second-settlement refusal is shown anywhere; the once key biogas-settlement:<id>:<installedYear>-<installedDay>:<capital>:<yearIndex> is keyed to the asset lifecycle, so a retire + rebuild in one year pays the 1,000,000c flat amount twice and mints the same DIGESTATE lot id again',
    );
    await expect(office.getByText(/biogas payment/i).first()).toBeVisible();
    await expect(office.getByText(/already settled/i)).toBeVisible();
  });

  test('Digestate appears as inventory, reaches NAV once, and cannot be relabelled as grain.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - no digestate lot is ever minted, and neither the inventory nor the NAV breakdown names digestate or says it is not a grain lot - the only reference is a glossary entry; after a retire + rebuild the duplicate lot id means consumeInventoryQuantity adjusts or deletes both lots at once, destroying one lot\'s booked value',
    );
    await expect(office.getByText(/not a grain lot/i)).toBeVisible();
    await expect(office.getByText(/digestate inventory/i)).toBeVisible();
  });

  test('Spreading digestate applies N/P/K through the normal nutrient system with no double credit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: F2 (High, Effective: Fail) and F3 (Medium) - spreading is only the unguided apply_digestate tool: it is not in the action catalog, applies min(lot, round(acres)) kg, credits nitrogen only (P/K are dropped) with a kg/ha rate that grows with field size because acres are never converted to hectares, and runs with no work order, operator, machine capacity, labour cost or manure winter/setback gates; no dialog previews N/P/K, handling cost or field nutrient levels',
    );
    await expect(office.getByText(/N\/P\/K/).first()).toBeVisible();
    await expect(office.getByText(/handling cost/i).first()).toBeVisible();
    await expect(office.getByText(/winter|setback/i).first()).toBeVisible();
  });

  test('Power export is blocked while pledged and the release path is one click away.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The desk is honest about having no energy installation yet.
    await expect(
      office.getByText(/No energy installations reported/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F6 (Low) - the power card has no lien badge, no pledged state and no release-lien action: the export block only arrives as the SALE_REQUIRES_LIEN_RELEASE code sentence from the unguided tool, which hardcodes release_lien even though the guard answers pay_off_lien until a payoff is posted, and the lien check runs before the no-export check',
    );
    await expect(
      office.getByRole('button', { name: /release lien/i }),
    ).toBeVisible();
    await expect(office.getByText(/pledged/i).first()).toBeVisible();
  });

  test('The whole chain repeats in a second year without double counting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/settle once a year/)).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - no settlement, digestate lot or export has happened in year one, so a second year cannot repeat the chain - nothing on the desk counts anything once, and within one year the retire + rebuild path can settle twice',
    );
    await expect(office.getByText(/counted once/i).first()).toBeVisible();
  });

  test('The digester, digestate and power surfaces show no raw tool name, JSON or domain id; the lot is named "Digestate", not its internal id.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await expect(action.getByText('That did not go through')).toBeVisible();
    test.fail(
      true,
      'gap: the refusal receipt prints the raw code SCALE_NOT_MET and the next step is the raw tool "buy_livestock", and no digestate lot is named at all',
    );
    expect(
      await action.getByText(/Code: /).count(),
      'no raw rejection code on the receipt',
    ).toBe(0);
    await plainLanguage(page);
  });

  test('The spread quantity is bounded by the lot, unit-labelled in kg and defaulted, and the field is chosen from a picker of eligible fields.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 (Effective: Fail) - there is no digestate lot and no spread dialog: apply_digestate takes no quantity at all (it consumes min(lot.quantity, max(1, round(acres)))), so there is no kg stepper bounded by the lot, no defaulted quantity and no field picker marked eligible',
    );
    await expect(
      office.getByRole('spinbutton', { name: /quantity|kg/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/kg remaining/i).first()).toBeVisible();
  });

  test('The build, spread and export dialogs show the deal (capital, N/P/K, handling cost, kWh × tariff, lien) before the confirm button is enabled.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'build_digester');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeHidden();
    test.fail(
      true,
      'gap: F8 (Low) and stage-01 - the build dialog states no capital (2,000,000c), cash after, kWh × tariff or lien state, so the deal is not visible before Review; the nav delta it would show is a horizon-ambiguous 0 that omits the digestate cost while immediate NAV falls 1,000,000c',
    );
    await expect(action.getByText(/capital/i).first()).toBeVisible();
    await expect(action.getByText(/cash after/i).first()).toBeVisible();
  });

  test('Each settlement ends in an in-dialog receipt with its journal line, and a second settlement attempt is refused there.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    // The refused build does keep its receipt in the dialog that started it.
    await expect(action.getByText(/Code: SCALE_NOT_MET/)).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - the in-dialog receipt exists for the refused build, but there is no settlement to receipt and no second-settlement refusal; the once key is per asset lifecycle, so a same-year rebuild settles again instead of being refused',
    );
    await expect(action.getByText(/already settled/i)).toBeVisible();
  });

  test('A test names the no-double-count behaviour: digestate reaches NAV once and a second annual settlement adds nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - digestate is never in NAV and no annual settlement runs, so the no-double-count behaviour is only an engine invariant (the once-key and ALREADY_SETTLED) with no player surface - and that once-key does not hold across a same-year retire + rebuild',
    );
    await expect(office.getByText(/counted once/i).first()).toBeVisible();
  });
});
