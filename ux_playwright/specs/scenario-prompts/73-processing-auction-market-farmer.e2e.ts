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
      'gap: the Market desk has no herd strip or pen badges, so the clocks are never shown per pen with days remaining - a clear row carries no day count at all',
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
      'gap: there is no outlet comparison card, so species price, fee breakdowns, shrink and cash-today versus receivable are never shown together',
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
      'gap: processor slot capacity by day is not published on the Market desk - the queue verb is not curated, so a full day cannot show "full" and a next open day',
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
      'gap: there is no outlet card or pen, so the shared gate cannot be compared across outlets or shown to consume nothing; certificate and traceability are "not checked"',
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
      'gap: weight advice is buried in a generic manage_markets dialog, is not labelled advisory, and has no outlet-card readout',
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
      'gap: there is no auction sheet or processor receivable ledger - the auction is a bare head-count form, and an unsold pen only returns AUCTION_UNSOLD',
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
      'gap: there is no season exit recap by outlet, and no NAV breakdown that proves herds, lots and receivables are counted once',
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
      'gap: there is no outlet card or receipt, and NO_DELIVERY_SLOT / AUCTION_UNSOLD have no plain-language entry; pens, outlets and days are not labelled choices',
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
      'gap: there is no outlet head stepper - the send-to-processing form has a plain head field and never shows the transport welfare limit for the chosen truck',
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
      'gap: there is no processor pickup day list - pickup day is a free number in the generic form with no capacity, so no day can be disabled as "full" with the next open day named',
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
      'gap: there is no outlet review stage showing both nets, the gates and the pickup or auction day, and no in-dialog receipt for it',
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
