import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Cow farmer (dairy / beef cattle only) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card on the farmstead map; a Herd
 * screen with Home, Dairy, Breeding, Feed, Health, Manure, Sell and History
 * tabs; a tank card, a calving-pen card and a manure gauge; suggestion cards,
 * journal lines, inbox results and the daily chore list.
 *
 * Analysis (Partially supported): a dairy student gets a real milk room with
 * tank temperature, SCC, components, withdrawal, milk hold and a sale-gate
 * banner, and cattle herds get species-specific tabs, but there is no lactation
 * curve, no calving calendar or dystocia/colostrum moment, no tank-dump
 * explanation trail, and beef finishing is a generic herd page with a
 * market-ready chip.
 *
 * Results (prompt_results/agent-readiness-v6/cow-farmer): partially functional;
 * findings 0 critical, 1 high, 2 medium, 1 low - the cattle loop is real and
 * deep, but F-COW-01 prices milk at 2.27x the calibrated Class III base,
 * F-COW-02 fires the dry-off alert 60 days late, F-COW-03 leaves synthetic-NMP
 * thresholds unenforced and F-COW-04 leaves two dairy helpers dead.
 */
const prompt = loadPrompt('scenario-prompts/02-cow-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the starter herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office.getByRole('button', { name: 'Open herd page for H-001' }).click();
  return office;
}

/** Open one herd tab by its exact player label. */
async function herdTab(page: Page, tab: string): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

/** The Dairy desk, which owns the bulk tank and the milk sale gate. */
async function dairyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Dairy');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Tank temperature, SCC and cooler service are visible before milk can be dumped.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText('Milk room', { exact: true })).toBeVisible();
    await expect(office.getByText(/No milking herd yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the tank card teaches the cold chain but does not explain a dump - dumpShareText reports a share and no history line says why the milk was dumped or when, and no dairy herd exists at the opening',
    );
    await expect(office.getByText(/tank temperature/i)).toBeVisible();
    await expect(office.getByText(/SCC/i)).toBeVisible();
  });

  test('Dry-off shows the lactation curve and the expected production change before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText('Milk room', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: lactation is one number (Lactation day) and the dry-off verb is a generic catalog action - no curve, peak or projected dry-off date is shown before confirming; F-COW-02 fires the dry-off alert 60 days late and F-COW-04 leaves lactationCurveFraction dead',
    );
    await expect(office.getByText(/lactation curve/i)).toBeVisible();
  });

  test('Calving shows colostrum timing and dystocia risk before assistance is needed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByRole('region', { name: 'Species header' })).toBeVisible();
    test.fail(
      true,
      'gap: calving is read-only - the reproduction timeline shows a due day but there is no calving calendar, colostrum countdown or dystocia-risk card, even though colostrum is a catalog action',
    );
    await expect(office.getByText(/colostrum/i)).toBeVisible();
    await expect(office.getByText(/dystocia/i)).toBeVisible();
  });

  test('A treatment withdrawal blocks both milk and meat sale and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await office.getByRole('tab', { name: 'Health', exact: true }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the herd gate covers meat and the milk gate lives on the Dairy desk - neither states the days remaining for both milk and meat, and no movement certificate view exists',
    );
    await expect(office.getByText(/day\(s\) (remaining|left)/)).toBeVisible();
  });

  test('Manure shows N/P/K units, storage level, setbacks and the winter ban before application.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    await expect(office.getByText('Manure structures', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Manure desk renders structures and compliance records, but no per-application preview puts N/P/K units, storage level, setbacks and the winter ban in front of the player; F-COW-03 leaves synthetic-NMP nutrient thresholds unenforced',
    );
    await expect(office.getByText(/N\/P\/K|nitrogen/i).first()).toBeVisible();
    await expect(office.getByText(/winter/i).first()).toBeVisible();
  });

  test('Every outlet - milk, cull cow, calf, auction, carcass - shows the same sale gate and the same reason when refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    await expect(gate.getByText('Traceability', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the gate is per family (herd, milk, flower, grain, cull) and not one shared surface - milk relies on the Dairy banner while cull, calf, auction and carcass have no outlet cards at all',
    );
    await expect(office.getByText(/sale gate/i).first()).toBeVisible();
  });

  test('The recap separates settled cash from estimated herd value, and says "not available" for any margin the engine does not publish.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // NAV is a real, published chip even before any recap is opened.
    await expect(office.getByText('NAV', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the season recap reports money and decision categories but has no herd-value or NAV reconciliation and no dairy or cattle line (milk sold, calves born, cull proceeds); no fixed-seed dairy-only or beef-only margin exists (COW-01 remains open)',
    );
    await expect(office.getByText(/settled cash/i)).toBeVisible();
    await expect(office.getByText(/not available/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the herd surface; pen, cow and outlet choices are pickers labelled by stage, condition and buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    test.fail(
      true,
      'gap: the herd surface does not label pen, cow and outlet choices by stage, condition and buyer - records render ids in monospace and the map chip is generic',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/stage/i).first()).toBeVisible();
  });

  test('Every number (kg fed, milk kg, SCC, tank C, treatment days, manure tonnes) is bounded, unit-labelled and defaulted where safe; estimates are marked and a missing reading says "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByRole('region', { name: 'Reserve meters' })).toBeVisible();
    test.fail(
      true,
      'gap: a missing component test renders "Not reported" rather than "not tested" with a last-test date, and no herd readout pairs a bounded field with an estimate marker',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test("The milk or cull sale dialog shows components, SCC deduction, base quote and net - with each line's source - before confirm, and ends in an in-dialog receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Cull quote' })).toBeVisible();
    test.fail(
      true,
      'gap: milk gets no settlement ticket (grain has the price-ladder estimate) and the cull quote is a linked-record row - no components, SCC deduction, base quote or net preview with sources exists; F-COW-01 prices the sale from the catalog 42c/lb while the calibrated Class III base is only a denominator',
    );
    await expect(office.getByText(/SCC deduction/i)).toBeVisible();
  });

  test('With the Sell dialog open: axe is clean for serious/critical violations, keyboard focus is trapped then returned, and 360 px shows no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sell dialog on the herd screen - only the sale-gate banner and cull quote - so its focus trap and keyboard path cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('dialog', { name: /sell/i })).toBeVisible();
  });

  test('A test names the tank dump path and the withdrawal block: warm milk and treated cows are refused with a reason and the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText('Milk room', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the desk names neither the tank dump path nor the withdrawal block with a next action - there is no dump action, no dump history and no blocked-sale remedy',
    );
    await expect(office.getByText(/dump/i)).toBeVisible();
    await expect(office.getByText(/withdrawal/i)).toBeVisible();
  });
});
