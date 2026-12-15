import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Elevator settlement ticket - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Elevator card; a Haul and settle flow;
 * the Settlement ticket panel; a bin-mixing warning dialog.
 *
 * Analysis (Partially supported): the haul-and-settle wizard previews an
 * estimate ticket with handling and a drying offer, warns on bin mixing, and
 * shows destination capacity, while the Settlement desk renders a ticket
 * receipt next to a ticket-versus-posted reconciliation; but the final ticket
 * collapses to at most five generic line patterns, dockage is never itemized
 * with both percentage and bushels, and a mismatched ticket does not block
 * Settle.
 */
const prompt = loadPrompt('sales-prompts/30-elevator-settlement-ticket-farmer.md');

/** The farm office with the Settlement desk open. */
async function settlementDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Settlement');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Settlement desk with the haul-and-settle wizard open inside it. */
async function haulWizard(page: Page): Promise<Locator> {
  const office = await settlementDesk(page);
  await office.getByRole('button', { name: 'Guided haul & settle' }).click();
  return office;
}

/** The receiving board shared by the desk and the wizard's first step. */
function destinationBoard(office: Locator): Locator {
  return office.getByRole('region', { name: 'Settlement destinations' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Lot quality is visible before a haul is booked.', async ({ page }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    const board = destinationBoard(office);
    await expect(board).toBeVisible();
    await expect(
      board.getByRole('button', { name: 'Rank buyers' }),
    ).toBeVisible();
    // The lot step names where quality comes from, and the board publishes
    // capacity, queue days and handling before anything is booked.
    await expect(
      office.getByText(/Quality comes from the market projection/),
    ).toBeVisible();
    await expect(
      office.getByText(/No elevator receiving slots are published|bu free/).first(),
    ).toBeVisible();
  });

  test('Inspection reveals defects and changes the grade the elevator uses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: no inspection panel reveals the defects or the grade the elevator assigns - the gauges are pre-haul lot readings and the ticket receipt shows only five generic line patterns',
    );
    await expect(
      office.getByRole('region', { name: 'Inspection panel' }),
    ).toBeVisible();
  });

  test('Bin-mixing is warned about before the load is combined, with the grade consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the mixing warning fires only once binMixingDockagePct is already positive on the lot, i.e. after mixing - there is no pre-mix warning, no lower-grade price projection and no Split action',
    );
    await expect(
      office.getByRole('region', { name: 'Bin-mixing warning' }),
    ).toBeVisible();
  });

  test('Every ticket line item is labeled and the lines sum to the total.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    await expect(
      office.getByText(/Select a ticket or contract to inspect its settlement/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the final ticket is a five-pattern digest (Quantity, Price, Basis, Discount, Net) and counts everything else as missing, so moisture shrink, grade discount and foreign-material dockage can fall outside the receipt and never sum on screen',
    );
    await expect(
      office.getByRole('table', { name: 'Settlement ticket lines' }),
    ).toBeVisible();
  });

  test('The ticket total equals the amount posted to cash or receivables.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: the reconciliation panel is advisory - Settle stays enabled because quick actions are gated only by availability, so a mismatched ticket can still be settled and no posted cash or receivable is locked to the ticket total',
    );
    await expect(
      office.getByRole('region', { name: 'Ticket reconciliation' }),
    ).toBeVisible();
  });

  test('Drying or cleaning offers a cost and an expected improvement before the player chooses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the only drying offer is "Dry first: the ticket docks X for moisture" with no cost, time or expected post-drying grade, and there is no cleaning offer at all',
    );
    await expect(
      office.getByRole('region', { name: 'Drying offer' }),
    ).toBeVisible();
  });

  test('A rejected load stays with the player, with the reason and a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: engine refusals return before the lot moves, but the dialog shows a generic outcome and no rejected-load card keeps the load with the elevator reason and a next step',
    );
    await expect(
      office.getByRole('region', { name: 'Rejected load' }),
    ).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the ticket and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: the settlement receipt board stores the posted net only, and neither the journal nor the inbox links a settlement result to its ticket and receipt',
    );
    await expect(
      office.getByRole('link', { name: /ticket and receipt/i }),
    ).toBeVisible();
  });

  test('No raw elevator id, ticket id or JSON appears on the ticket; the header shows buyer, truck and lot names, with ids in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: settlement records and receiving-day rows print raw ids in mono, and there is no ticket header naming buyer, truck and lot with the ids tucked into a disclosure',
    );
    await expect(
      office.getByRole('table', { name: 'Ticket header' }),
    ).toBeVisible();
  });

  test('Every dockage line shows its percentage and bushels with units, and the total is reconciled against the posted amount before Settle is enabled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: dockage is never itemized with both a percentage and bushels (the inspection gauges show percentages only and several sit on a display scale), and Settle is never gated on a reconciliation against the posted amount',
    );
    await expect(
      office.getByRole('region', { name: 'Dockage lines' }),
    ).toBeVisible();
  });

  test('The pre-haul estimate is labelled and ranged; the settled ticket is visually distinct from it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the estimate footer says "estimate - not a promise" but carries no range, and the settled receipt reuses the same Receipt component with no settled treatment to tell it apart',
    );
    await expect(office.getByText('(estimate)')).toBeVisible();
  });

  test('Settling ends on an in-dialog receipt with a "Book another haul" action, and a test names the reconciliation: ticket total equals posted cash or receivable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the haul wizard closes after confirm and ChoreWizard has no receipt stage, so settling never ends on an in-dialog receipt with "Book another haul", and nothing names the ticket-total-versus-posting reconciliation',
    );
    await expect(
      office.getByRole('button', { name: 'Book another haul' }),
    ).toBeVisible();
  });

  test('The ticket is a semantic table, axe-clean, with no horizontal overflow at 360 px and its total visible without scrolling.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket table, so no semantic table, sticky total or ticket-scoped 360 px layout exists',
    );
    await expect(
      office.getByRole('table', { name: 'Settlement ticket' }),
    ).toBeVisible();
  });
});
