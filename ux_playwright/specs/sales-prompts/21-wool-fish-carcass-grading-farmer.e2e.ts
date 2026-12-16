import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Wool, fish and carcass grading - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Holdings > Animal products; a "This week at
 * the processor" card; wool, fish and carcass lot cards; the sale dialog and
 * receipt.
 *
 * Analysis (Partially supported): the Wool tab publishes clip grade, fleece
 * age and whether the clip is taken, the pond card publishes a persisted grade
 * with survival, oxygen, season window and a harvest verb, and the Processing
 * desk shows graded packhouse lots with a grade ladder; the engine derives
 * real beef, pork and sheep carcass grades and has processor acceptance
 * reasons with a price multiplier - but there is no animal-products shelf, no
 * dressing yield exists in the engine at all, and no screen shows a
 * processor's acceptance rules or a processor ticket.
 *
 * Results (prompt_results/agent-sales-readiness-v2/21-wool-fish-carcass-grading-farmer):
 * Ready with defects; findings 2 medium, 4 low - a C-grade fish lot can never be
 * sold or disposed of and blocks other fish sales (F-21-01), dressing share is
 * species-specific at the processor but 0.74 for all species at auction
 * (F-21-02), the acceptance multiplier is a readout only (F-21-03),
 * WOOL_CENTS_PER_LB duplicates the catalog price (F-21-04), fish has no product
 * row (F-21-05) and carcass grade/yield are not observable pre-sale (F-21-06).
 */
const prompt = loadPrompt('sales-prompts/21-wool-fish-carcass-grading-farmer.md');

/** The farm office with one desk open. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The tool names this session advertises. */
async function toolNames(page: Page, sessionId: string): Promise<readonly string[]> {
  const context = await turnContext(page.request, sessionId);
  return (context.tools ?? []).map((tool) => tool.name);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every product shown on the shelf can actually be sold somewhere.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // Real inventory products with units and values are published.
    await expect(
      office.getByRole('heading', { name: 'Inventory' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Product' }),
    ).toBeVisible();
    // Engine authority (stage 2): the product and fish outlets are exposed.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const names = await toolNames(page, sessionId);
      expect(names, 'the product sale tool is exposed').toContain(
        'sell_product',
      );
      expect(names, 'the sole fish outlet is exposed').toContain('sell_fish');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: products appear only in the generic market lot and inventory tables - there is no animal-products shelf grouping wool, fish and carcass, so sellability per product is never shown; F-21-05 notes fish has no product-catalog row and sells only through its dedicated outlet',
    );
    await expect(
      office.getByRole('region', { name: 'Animal products' }),
    ).toBeVisible();
  });

  test('Grade and dressing yield appear on the lot, the quote and the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    // The packhouse is honest about what it does not publish.
    await expect(office.getByText('Packhouse').first()).toBeVisible();
    await expect(
      office
        .getByText(/No graded lots in the cooler\./)
        .or(office.getByText(/No packhouse lines are installed/))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: dressing yield does not exist in the engine, so it can appear nowhere - the fleece panel has a grade but no yield, and the packhouse says harvest, cooling and sale lots are not published; F-21-06 leaves carcass grade and the payout basis unobservable before the sale',
    );
    await expect(office.getByText(/dressing yield/i)).toBeVisible();
  });

  test('The receipt net equals the processor ticket total.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no processor ticket and no animal-product receipt to reconcile - the persisted receipt board is elevator-only; F-21-03 also leaves the acceptance price multiplier as an echoed readout',
    );
    await expect(office.getByText(/processor ticket/i)).toBeVisible();
  });

  test('A processor rejection is visible, explained and keeps the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: processor acceptance reasons and the welfare/weight multiplier exist only in the engine - no delivery flow surfaces a rejection with its reason or keeps the lot in a holding pen',
    );
    await expect(office.getByText(/holding pen/i)).toBeVisible();
  });

  test('Dockage or yield loss reduces the posted amount, not just the label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dockage or yield-loss line reduces a posted animal-product amount',
    );
    await expect(office.getByText(/dockage/i)).toBeVisible();
  });

  test('Unit of measure is shown consistently through the whole flow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('columnheader', { name: 'Unit' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: units exist in the inventory table, but no grading flow carries lb, kg, head or bu from lot to quote to receipt - the wool panel shows no lb and the pond no kg of fish',
    );
    await expect(office.getByText(/dressing yield %/i)).toBeVisible();
  });

  test('The player can compare the same product across buyers before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buyer board compares counterparties by standing, not one product\'s net across outlets - no per-unit bid for a wool, fish or carcass lot exists; F-21-02 gives beef 0.62 at the processor but 0.74 at auction',
    );
    await expect(office.getByText(/per-unit bid/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links back to the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: no animal-product result is posted with a link back to its lot',
    );
    await expect(page.getByText(/links back to the lot/i)).toBeVisible();
  });

  test('Every product, grade and unit on the shelf exists in the catalog and can be sold somewhere; no placeholder product or grade path is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('columnheader', { name: 'Product' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no shelf catalogue view proving each product and grade path is sellable - the grade tables exist in the engine but are never cross-checked against the catalog on screen',
    );
    await expect(office.getByText(/can be sold somewhere/i)).toBeVisible();
  });

  test("The delivery dialog states each processor's acceptance rule and the deal (weight, grade, yield, dockage, net) before Confirm, and ends in the ticket receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Animals');
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no delivery dialog lists processor acceptance rules or a weight/grade/yield/dockage/net deal block, and no ticket receipt follows',
    );
    await expect(office.getByText(/acceptance rule/i)).toBeVisible();
  });

  test('Yield is labelled as a percent with its basis and marked as an estimate when projected; a lot with no grade reads "not graded".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dressing-yield percentage exists with a basis or estimate marker, and an ungraded lot prints "ungraded", not "not graded"',
    );
    await expect(office.getByText(/not graded/i)).toBeVisible();
  });

  test('At 360 px the processor ticket has no horizontal overflow, targets are 44 px, and axe is clean with the delivery dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that the receipt net equals the processor ticket total.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt and processor ticket exist to reconcile',
    );
    await expect(office.getByText(/ticket total/i)).toBeVisible();
  });
});
