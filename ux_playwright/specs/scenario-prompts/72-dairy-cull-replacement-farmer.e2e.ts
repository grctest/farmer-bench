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
 * Dairy-cull and replacement farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Dairy desk with a roster table; the Cull
 * card; the Replacement market sheet; the Arrival checklist; the Outlets
 * comparison; the season summary.
 *
 * Analysis (Partially supported): the herd page shows an ordered sale gate
 * and a cull-quote record block, the Animals and Market desks expose buy,
 * sell, auction and cull verbs plus a raw Culls slice, and housing occupancy
 * is a gauge; but there is no roster with cull score and empty stalls, no
 * outlet comparison, arrival checklist or replacement market, and the cull
 * verb has no head stepper or outlet picker.
 *
 * Results (prompt_results/agent-readiness-v6/dairy-cull-replacement-farmer):
 * partially functional; findings 0 high, 1 medium, 3 low - the deadstock
 * rejection names an unusable depopulate remedy (F2), the lactation premium
 * prices the first dairy herd (F1), the direct cull has no pre-trade quote (F3)
 * and replacement pressure is advisory only (F4); DC-01 no longer reproduces
 * and DC-02 is resolved.
 */
const prompt = loadPrompt('scenario-prompts/72-dairy-cull-replacement-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The cull quote is state-derived and the player cannot raise it with a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The Sell tab publishes a Cull quote block (empty when no quote exists).
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 - the Cull quote block is a linked-record list with no class, weight, per-head price or deductions; the real quote is a raw Market slice with engine keys, and no note says a player label cannot raise it (caller class/lateness can only worsen the quote and caller prices are ignored), while F3 leaves cull_livestock without a pre-trade quote',
    );
    await expect(office.getByText(/cannot raise/i)).toBeVisible();
    await expect(office.getByText(/per head/i).first()).toBeVisible();
  });

  test('Every outlet shows the same standstill, quarantine, withdrawal and certificate flags.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    // The herd gate does publish each flag in engine order...
    await expect(gate.getByText('Movement standstill', { exact: true })).toBeVisible();
    await expect(gate.getByText('Quarantine', { exact: true })).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 is functional engine-side (one shared gate for live sale, auction, processor, product lot and carcass), but there is no Outlets comparison, so the flags are shown once per herd and never side by side across auction, processor and live sale; certificate and traceability stay "not checked"',
    );
    await expect(
      office.getByRole('region', { name: /outlets/i }),
    ).toBeVisible();
  });

  test('Empty stalls and days empty are visible before a purchase decision.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // Housing occupancy is a real gauge surface when housing exists.
    await expect(office.getByText('Housing capacity').first()).toBeVisible();
    await expect(
      office.getByText(/No housing capacity reported|\d+\/\d+ head/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Low) - the roster shows head occupancy but no empty-stall count or days-empty figure, and no empty-stall time is priced, so the cost of an empty stall is invisible before a replacement purchase',
    );
    await expect(office.getByText(/empty stall/i).first()).toBeVisible();
  });

  test("A replacement's age, weight, lactation and price basis are shown before purchase.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Low) - there is no Replacement market sheet; Buy animals is a species/head/housing form with no heifer list, age, weight, lactation day or "what you get" line, and it cannot show the lactation premium the dairy facade books (from persisted state, and from the first dairy herd rather than the receiving one); DC-01 no longer reproduces',
    );
    await expect(
      office.getByRole('region', { name: /replacement/i }),
    ).toBeVisible();
  });

  test('Auction commission and bid spread are itemized on the net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 has auction commission bps, yardage, shrink and the bid-spread fraction engine-side, but no auction outlet row exists on a cull card, so they are never itemized on a net - the Auctions slice covers machines and land only',
    );
    await expect(office.getByText(/bid spread/i).first()).toBeVisible();
  });

  test('Processor slots and pickup receivables are visible and finite.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - the processor queue has no card (slots default to 500 head/day) and pickup receivables stay engine-side; the DEADSTOCK_NOT_SALEABLE rejection names depopulate, which needs a reportable-disease standstill and may not clear dead rows, instead of husbandry_task task=dispose',
    );
    await expect(office.getByText(/processor slots/i).first()).toBeVisible();
    await expect(office.getByText(/receivable/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 leaves economic viability not established (no 365-day run), and the Animals desk has no turnover season summary; the recap has a herd-value row only, so technical support and economic viability are never separated',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or animal id appears on the roster, cull card or market sheet; herds and outlets are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // The herd is named by its raw id in mono, not by a labelled choice.
    await expect(office.getByText('H-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the roster leads each herd with its raw id and there is no cull card or market sheet with labelled herd and outlet choices; the roster is a herd list, not a per-animal roster, and the cull quote is labelled only for the sell outlet (F3)',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Cull head is a bounded whole number with its unit and default, and the quote total updates from it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the cull verb carries no inputs, so there is no head stepper, no unit, no default and no quote total to update; the quote is per head from cullValueCents x cullPriceCurve',
    );
    await expect(
      office.getByRole('spinbutton', { name: /cull head/i }),
    ).toBeVisible();
  });

  test('A blocked outlet is disabled with its gate named, and a missing quote reads "not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no outlet rows exist to be disabled with a gate, and a missing cull quote is an empty linked list rather than "quote not published"; an unavailable quote must never read $0.00',
    );
    await expect(office.getByText(/quote not published/i)).toBeVisible();
  });

  test('The review shows the quote, outlet net, replacement price and stall change before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull/replace review stage restating quote, outlet net, replacement price and stall change, and no in-dialog receipt (seal, head, outlet, gross, deductions, net, stall count) for it',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the roster has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the roster row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-cow roster row cull action to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await office.getByRole('button', { name: /cull/i }).first().click();
  });
});
