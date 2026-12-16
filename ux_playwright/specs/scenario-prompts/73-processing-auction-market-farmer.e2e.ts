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
 * Processing-and-auction-market farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Sale line" header
 * (ready head, gate clocks, processor capacity, auction day), the herd strip,
 * the outlet comparison card, the movement certificate drawer and the
 * settlement tray; the Barn view for herd detail.
 *
 * Analysis (Partially supported): livestock can be sent to processing,
 * auctioned or culled through generic action forms, the Market desk carries
 * bounded Culls, Auctions (machines and land) and Disposal slices, and
 * receivables appear in the contract book; but there is no Sale line header,
 * pen strip, processor-versus-auction comparison, processor day queue, auction
 * sheet, movement certificate drawer or exit recap.
 *
 * Results (prompt_results/agent-readiness-v6/processing-auction-market-farmer):
 * partially functional; findings 0 high, 2 medium, 1 low - pickup-day capacity
 * is checked against today and never reserved (F1), an unbounded pickupDay can
 * persist an invalid scheduled item (F2), and the deadstock rejection names an
 * unusable remedy (F3); PA-01 no longer reproduces (herdId is read).
 */
const prompt = loadPrompt('scenario-prompts/73-processing-auction-market-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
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
  test('Every pen shows withdrawal, quarantine and standstill clocks with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    // The gate names each clock for the herd, but there is no pen strip.
    await expect(gate.getByText('Movement standstill', { exact: true })).toBeVisible();
    await expect(gate.getByText('Quarantine', { exact: true })).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 proves one shared gate across every live outlet, but the Market desk has no herd strip or pen badges, so the clocks are never shown per pen with days remaining - a clear row carries no day count at all',
    );
    await expect(
      office.getByRole('region', { name: /herd strip/i }),
    ).toBeVisible();
  });

  test('The outlet comparison shows species-specific price and the full fee breakdown for processor and auction, with cash-today versus receivable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2/3 compute species-specific processor payout and auction commission/yardage/shrink engine-side, but there is no outlet comparison card, so they are never shown together with cash-today versus receivable',
    );
    await expect(
      office.getByRole('region', { name: /outlet comparison/i }),
    ).toBeVisible();
    await expect(office.getByText(/cash today/i)).toBeVisible();
  });

  test('Processor slot capacity is finite and visible, and a full day offers a next-day alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - processor slot capacity by day is not published on the Market desk (the queue verb is not curated), pickup-day capacity is checked against today and never reserved, so a full day cannot show "full" and a next open day',
    );
    await expect(office.getByText(/slots left|capacity left/i).first()).toBeVisible();
  });

  test('The same gate blocks the same pen across every outlet, and a blocked sale consumes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 is functional engine-side (the same gate, returning before any head or cash move, is called by auction, processor, cull and product paths), but there is no outlet card or pen to compare it across outlets; F3 also maps DEADSTOCK_NOT_SALEABLE to depopulate instead of husbandry_task task=dispose, and certificate/traceability are "not checked"',
    );
    await expect(
      office.getByRole('region', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Weight advice is labeled advisory and cannot create a price or bypass a gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 confirms weight advice is purely advisory engine-side (no price field, no mutation, no gate bypass), but it is buried in a generic manage_markets dialog, is not labelled advisory, and has no outlet-card readout',
    );
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('Auction gavel, fees and net appear on one receipt, and processor receivables clear once on their date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 3/6 settle auction net (seeded bids, reserve 0.85 of book, 2.5% shrink, 0.16 spread, commission/yardage) and processor receivables exactly once engine-side, but there is no auction sheet or receivable ledger - the auction is a bare head-count form, and an unsold pen only returns AUCTION_UNSOLD',
    );
    await expect(office.getByText(/gavel/i).first()).toBeVisible();
    await expect(office.getByText(/receivable/i).first()).toBeVisible();
  });

  test('The exit recap counts head and net by outlet and shows NAV without double counting herds, lots and receivables.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 6 finds no NAV double count (herds, inventory and receivables are separate buckets) and stage 7 leaves economic viability not established, but there is no season exit recap by outlet showing that breakdown',
    );
    await expect(
      office.getByRole('region', { name: /exit recap/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, gate code or auction code appears on the outlet card or receipt; pens, outlets and days are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // The gate's statuses are words, not codes.
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet card or receipt, and NO_DELIVERY_SLOT / AUCTION_UNSOLD have no plain-language entry; pens, outlets and days are not labelled choices, and F2 admits an unbounded pickup day',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Head is a bounded whole number with its unit and default, capped by the transport welfare limit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet head stepper - the send-to-processing form has a plain head field and never shows the transport welfare limit for the chosen truck, though transport welfare settles the processor payout engine-side',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('A full processor day is disabled with "full" and the next open day named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F1/F2 (Medium) - there is no processor pickup day list: pickup day is a free number in the generic form with no reserved capacity (and an unbounded value can break the Night invariant), so no day can be disabled as "full" with the next open day named',
    );
    await expect(office.getByText(/^full$|full · next/i)).toBeVisible();
  });

  test('The review shows both nets, the gates and the pickup or auction day before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet review stage showing both nets, the gates and the pickup or auction day, and no in-dialog receipt (seal, head, outlet, gavel or processor price, commission, yardage, shrink, fees, net, cash-today or receivable) for it',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the pen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet comparison or pen row to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await office.getByRole('button', { name: /pen|outlet/i }).first().click();
  });
});
