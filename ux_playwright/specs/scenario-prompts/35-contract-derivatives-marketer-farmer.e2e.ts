import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Contract and derivatives marketer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Book" header (open
 * contracts, priced units, unpriced units, margin, receivables), the contract
 * book, the offer board, the option chain, the plan sheet and the collections
 * tray; the Grain sale wizard for delivery.
 *
 * Analysis (Partially supported): the Market desk has a real contract book
 * with contracts, receivables and negotiation tabs plus fee bands and default
 * markers, but the option chain, the marketing plan sheet with forecast
 * calibration, the Book header and the roll/cancel/force-majeure verbs are
 * absent.
 *
 * Results (prompt_results/agent-readiness-v6/contract-derivatives-marketer-farmer):
 * partially ready; the contracting and hedging surface is real and
 * engine-priced - contracts are clamped to engine offers and published bands,
 * roll/cancel reprice from the engine spot and clamp fee overrides,
 * settlements and collections post once, buyer defaults haircut and blacklist
 * appealably, option premiums/margins use engine marks and ignore caller
 * underlying prices - findings 1 medium, 1 low: no physical-grain hedge
 * constraint is enforced on options or futures (M35-R1) and rolling a forward
 * defaults its new delivery day to today (M35-R2); economics not established.
 */
const prompt = loadPrompt('scenario-prompts/35-contract-derivatives-marketer-farmer.md');

/** The Market desk with its contract book scrolled into view. */
async function marketDesk(page: import('@playwright/test').Page) {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A contract row separates futures price, basis, fees and penalty terms and shows committed versus held units.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const book = office.getByRole('heading', { name: 'Contract book' });
    if (await book.isVisible().catch(() => false)) {
      // The book exists with its three sections.
      await expect(
        office.getByRole('tablist', { name: 'Contract book sections' }),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: no contract row separates futures price, basis, fees and penalty terms, or shows committed versus held units - price and basis share one line and fee bands sit at the bottom of the book',
    );
    const row = office.getByRole('region', { name: 'Contract row' });
    await expect(row).toBeVisible();
    for (const term of ['Futures', 'Basis', 'Fees', 'Penalty', 'Committed', 'Held']) {
      await expect(row.getByText(term)).toBeVisible();
    }
    // Engine authority (stage 2): the forward is priced by the engine offer,
    // and a caller floor/basis is clamped to the published band and echoed.
    await expect(row.getByText(/engine offer/i).first()).toBeVisible();
    await expect(row.getByText(/clamped to the published band/i).first()).toBeVisible();
  });

  test('A roll or cancel previews the engine mark, the fee and the units released.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    test.fail(
      true,
      'gap: no roll or cancel preview shows the engine mark, the fee and the units released - the contract row only offers Contract terms, and there are no roll/cancel catalog verbs',
    );
    await expect(office.getByRole('button', { name: 'Roll' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Cancel' })).toBeVisible();
    const preview = office.getByRole('region', { name: 'Roll preview' });
    await expect(preview).toBeVisible();
    await expect(preview.getByText(/engine mark/i)).toBeVisible();
    await expect(preview.getByText(/fee/i)).toBeVisible();
    await expect(preview.getByText(/units released/i)).toBeVisible();
    // M35-R2 (Low): an omitted delivery day re-dates the contract to today;
    // the preview must require a day later than the current window and refuse
    // the same or an earlier one.
    await expect(preview.getByText(/delivery day required/i)).toBeVisible();
    await expect(preview.getByText(/later than the current window/i)).toBeVisible();
    // Force majeure relief is granted only on recorded evidence.
    await expect(office.getByText(/force majeure.*evidence/i).first()).toBeVisible();
  });

  test('An option position shows premium, margin, worst case, expiry and the lot it hedges.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The positions book is honestly empty-or-listed today, with no chain.
    const positions = office.getByRole('heading', { name: 'Positions & options' });
    if (await positions.isVisible().catch(() => false)) {
      await expect(positions).toBeVisible();
    }
    // Engine authority (stage 1/5): the option and market reads are
    // phase-free and read-only, and option marks come from the engine market.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of ['get_options', 'get_market_prices', 'get_market_standing']) {
        const tool = context.tools?.find((entry) => entry.name === name);
        expect(tool, `${name} is advertised`).toBeDefined();
        expect(tool?.readOnly, `${name} only reads`).toBe(true);
        expect(tool?.phase, `${name} works in every phase`).toBe('*');
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no option position card shows premium, margin, worst case, expiry or the physical lot it hedges - positions are only counted, even though marketPositions is projected',
    );
    const card = office.getByRole('region', { name: 'Option position' });
    await expect(card).toBeVisible();
    for (const line of ['Premium', 'Margin', 'Worst case', 'Expiry', 'Hedges lot']) {
      await expect(card.getByText(line)).toBeVisible();
    }
    // M35-R1 (Medium): no physical-grain backing check exists at open or
    // settlement, so a naked position settles exactly like a hedge.
    await expect(card.getByText(/backed by stored grain/i).first()).toBeVisible();
    await expect(card.getByText(/speculative margin/i).first()).toBeVisible();
  });

  test('A receivable and a buyer default are visible with due date, haircut, appeal path and standing effect.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const book = office.getByRole('heading', { name: 'Contract book' });
    if (await book.isVisible().catch(() => false)) {
      await office.getByRole('tab', { name: 'Receivables' }).click();
      await expect(office.getByText('Outstanding')).toBeVisible();
      // Default markers are listed when the book has any.
      const defaults = office.getByText(/^Defaults: /);
      if (await defaults.isVisible().catch(() => false)) {
        await expect(defaults).toBeVisible();
      }
    }
    test.fail(
      true,
      'gap: the receivables tab has buyer, due, amount and status, but no default haircut line, no appeal action and no standing effect - appeal evidence readiness is only a sentence',
    );
    const tray = office.getByRole('region', { name: 'Collections tray' });
    await expect(tray).toBeVisible();
    await expect(tray.getByText(/haircut/i)).toBeVisible();
    await expect(tray.getByRole('button', { name: /appeal/i })).toBeVisible();
    await expect(tray.getByText(/standing/i)).toBeVisible();
    // Engine authority (stage 4): the collection is booked once per contract
    // (COLLECT-<contractId>) and a satisfied appeal clears the default markers
    // and restores standing.
    await expect(tray.getByText(/booked once/i)).toBeVisible();
    await expect(tray.getByText(/restores standing/i)).toBeVisible();
  });

  test('The plan sheet keeps revision history, and a forecast is visibly distinct from an engine price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const signals = office.getByRole('heading', { name: 'Marketing signals' });
    if (await signals.isVisible().catch(() => false)) {
      // A plan status and target count are shown, but nothing more.
      await expect(office.getByText('Plan', { exact: true })).toBeVisible();
    }
    test.fail(
      true,
      'gap: the plan is a status word and a target count - there is no plan sheet, no revision history and no visual separation between forecast records and engine prices',
    );
    const sheet = office.getByRole('region', { name: 'Plan sheet' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText(/revision/i).first()).toBeVisible();
    await expect(sheet.getByText(/forecast/i).first()).toBeVisible();
    await expect(sheet.getByText(/engine price/i).first()).toBeVisible();
    // Engine authority (stage 6): calibration is scored from replayed market
    // closes (MAE, RMSE, bias), and a forecast never feeds prices.
    await expect(sheet.getByText(/MAE|RMSE|bias/i).first()).toBeVisible();
    await expect(sheet.getByText(/does not feed prices/i).first()).toBeVisible();
  });

  test('Every settlement line is marked settled or estimate and matches the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: no settlement receipt marks each line settled or estimate, and none reconciles with the ledger - the receipt board keeps only the posted net',
    );
    const receipt = office.getByRole('region', { name: 'Settlement receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/settled/i).first()).toBeVisible();
    await expect(receipt.getByText(/estimate/i).first()).toBeVisible();
    await expect(receipt.getByText(/ledger/i)).toBeVisible();
    // Engine authority (stage 2/5): the engine price is the authority and any
    // caller price or option mark is echoed as ignored.
    await expect(receipt.getByText(/caller price.*ignored/i).first()).toBeVisible();
  });

  test('No forecast or caller-supplied price ever appears as settlement truth.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const signals = office.getByRole('heading', { name: 'Marketing signals' });
    if (await signals.isVisible().catch(() => false)) {
      // Forecast rows are listed as open or resolved, never as a settled price.
      await expect(office.getByText(/open|resolved/).first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: forecast records carry no "does not move prices" statement and are not marked as records rather than settlement truth',
    );
    await expect(office.getByText(/does not move prices/i).first()).toBeVisible();
    // Stage 6: forecasts are dated records scored after the fact, never
    // inputs to market physics.
    await expect(office.getByText(/records, not prices/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the offer board, contract book or option chain; contracts and lots are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    test.fail(
      true,
      'gap: the Market desk prints raw product and record ids in the open (mono ids on the price board and in the market records list)',
    );
    await noEngineIds(page);
  });

  test('Every price, basis, units and strike field is bounded, unit-labelled and defaulted where safe; the units field cannot exceed the unpriced units shown beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    test.fail(
      true,
      'gap: no price, basis, units or strike field is rendered with bounds, a unit chip and a default, and no unpriced-units cap is shown beside units',
    );
    await office.getByRole('tab', { name: 'Negotiation' }).click();
    const composer = office.getByRole('heading', { name: 'Offer composer' });
    await expect(composer).toBeVisible();
    await expect(composer.getByText(/unpriced units/i)).toBeVisible();
    // Engine authority (stage 2/5): basis is bounded by its maximum absolute
    // cents per bushel, and strikes come from the catalog, never typed.
    await expect(composer.getByText(/basis band/i)).toBeVisible();
    await expect(composer.getByText(/catalog strikes/i)).toBeVisible();
  });

  test('Current position (units held, margin posted, open contracts) sits next to every choice, and forecasts are visually separated from engine prices.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    test.fail(
      true,
      'gap: no choice carries the current position beside it, and forecasts are not visually separated from engine prices',
    );
    const beside = office.getByRole('region', { name: 'Position beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/units held/i)).toBeVisible();
    await expect(beside.getByText(/margin posted/i)).toBeVisible();
    await expect(beside.getByText(/open contracts/i)).toBeVisible();
    // The Book header separates priced from unpriced units and keeps the
    // forecasts visually apart from engine prices.
    await expect(beside.getByText(/priced.*unpriced|unpriced.*priced/i)).toBeVisible();
    await expect(beside.getByText(/your forecast/i)).toBeVisible();
  });

  test("Signing a contract ends in an in-dialog receipt, and a test names it: a signed contract's units leave the unpriced pool and its fee appears in the settlement lines.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    test.fail(
      true,
      'gap: there is no signing flow with an in-dialog receipt showing units leaving the unpriced pool and the fee posting to settlement lines',
    );
    const receipt = office.getByRole('region', { name: 'Contract receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/unpriced/i)).toBeVisible();
    await expect(receipt.getByText(/fee/i)).toBeVisible();
    await expect(receipt.getByRole('button', { name: /do another/i })).toBeVisible();
    // The signed row keeps the delivery slot and the committed units.
    await expect(receipt.getByText(/delivery slot/i)).toBeVisible();
    await expect(receipt.getByText(/committed units/i)).toBeVisible();
  });
});
