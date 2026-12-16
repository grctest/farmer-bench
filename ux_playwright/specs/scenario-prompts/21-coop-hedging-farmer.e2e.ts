import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Co-op and price-hedging farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a position ribbon
 * (patronage, contracts, options, futures, reputation), the co-op card, the
 * contract book, the hedge ticket, the negotiation room and the collections
 * tray; the Settlement desk for receipts; the Grain sale wizard for delivery.
 *
 * Analysis (Partially supported): the contract book, the negotiation room and
 * the positions book are genuinely strong surfaces with honest bands, fee
 * menus and margin-call detail, but co-op membership, capital calls,
 * patronage settlement and failure write-down exist only as engine tools with
 * a read-only finance tile, and no hedge ticket shows a worst case.
 *
 * Results (prompt_results/agent-readiness-v6/coop-hedging-farmer): partially
 * functional; findings 0 critical, 0 high, 0 medium, 2 low - a negotiated sale
 * can take quantity from the caller when the accepted offer has no persisted
 * quantity (F21-A), and the buyer-default collection leg never books at the
 * published zero recovery constant (F21-B); the earlier fee-override findings
 * are verified fixed. Verified: co-op equity is a NAV bucket at the 15%
 * haircut, forward/HTA/options/futures reject caller economics, the
 * negotiation reservation stays hidden, and a margin call has a 3-night cure.
 */
const prompt = loadPrompt('scenario-prompts/21-coop-hedging-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A contract row separates futures price, basis, fees and penalty terms, and shows the delivery slot and unit requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The book shell and its fee bands are real; the per-row ticket is not.
    await expect(office.getByText('Contract book')).toBeVisible();
    await expect(office.getByText(/Published fee bands/i)).toBeVisible();
    test.fail(
      true,
      'gap: a signed row separates price and basis but shows no pre-signing ticket with shortfall penalty and delivery-unit requirement, and with no contract on the book there is no row to read them from',
    );
    await expect(office.getByText(/delivery slot/i)).toBeVisible();
  });

  test('An option or futures ticket shows premium or margin, worst case and the liquidation rule before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The positions book lists options with premium, break-even and expiry.
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: there is no hedge ticket - opening an option or future is a generic form, the chain is never a ladder with intrinsic and time value, and no screen states worst case or the liquidation rule; results stage 4 verifies the premium is engine-derived from the underlying mark, days and standing, futures post FUTURES_INITIAL_MARGIN_RATE = 8% initial margin, and a maintenance breach sets a 3-night cure before force liquidation',
    );
    await expect(office.getByText(/worst case/i)).toBeVisible();
    await expect(office.getByText(/liquidat/i).first()).toBeVisible();
    await expect(office.getByText(/8%|margin rate/i).first()).toBeVisible();
  });

  test('A margin call names the amount, the cure days and the consequence of inaction.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: the margin-call block only exists inside market depth when a futures position is open - there is no alert, no Guided recommendation and no prefill into deposit_futures_margin; results stage 4 verifies FUTURES_MARGIN_CURE_DAYS = 3 with a MARGIN_CALL notice naming deposit_futures_margin, and a token deposit does not restart the cure clock',
    );
    await expect(office.getByText(/cure days/i)).toBeVisible();
    await expect(office.getByText(/3 nights?|three nights?/i).first()).toBeVisible();
  });

  test('The negotiation room shows rounds, expiry and the market band but never the hidden reservation price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: the negotiation room renders only inside a live session - on the opening farm there is no band bar, round count or expiry to read, and no post-session explanation of a refusal',
    );
    await expect(office.getByText(/hidden reservation/i)).toBeVisible();
  });

  test('A buyer default is shown with its haircut, appeal path and standing effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: there is no collections tray with a default notice, haircut, appeal path and restored standing - appeal_contract_default exists only as a generic action; results stage 3/6 verify a buyer default applies the 50% BUYER_DEFAULT_HAIRCUT_PCT to the receivable, records a -25 default reputation (-30 above 100,000 c lost) and blacklists the buyer, with appeal_contract_default registered - but F21-B shows BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0, so the COLLECT-<contract> leg is never booked',
    );
    await expect(office.getByText(/haircut/i)).toBeVisible();
    await expect(office.getByText(/50%|collection/i).first()).toBeVisible();
  });

  test('Co-op equity, capital calls and patronage appear in NAV once, in the correct bucket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The co-op tile publishes equity, patronage and a capital call.
    await expect(office.getByText('Co-op capital')).toBeVisible();
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: co-op patronage, equity and capital calls are their own read-only panel with no bucket in the NAV breakdown, so they cannot be traced into NAV once; results stage 2/7 verify co-op equity is a NAV bucket at the published 15% haircut in both bases, the invariant ties equityCents to the co-op_equity ledger balance, patronage splits 50/50 cash/equity once per year, and a failure write-down clears the ledger asset once',
    );
    await expect(office.getByText(/co-op equity in NAV/i)).toBeVisible();
    await expect(office.getByText(/15%|haircut/i).first()).toBeVisible();
  });

  test('The settlement receipt marks each line settled or estimate and matches the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt board shows a contract settlement as null while open and never stamps each line settled or estimate, nor reconciles it against the posted amount',
    );
    await expect(office.getByText(/~ = estimate/)).toBeVisible();
  });

  test("No raw contract, position or tool id is shown on the Market desk; ids live only in the book's disclosure.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: product and record ids are printed in monospace on the open surface, with no disclosure holding them back',
    );
    await plainLanguage(page);
    await expect(office.getByText(/show ids|hide ids/i)).toBeVisible();
  });

  test('Every hedge number (strike, quantity, premium, margin) is bounded, unit-labelled and defaulted from the engine mark where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: the hedge ticket does not exist - strike, quantity, premium and margin are generic form fields, never bounded by the chain or defaulted from the engine mark',
    );
    await expect(
      office.getByRole('spinbutton', { name: /strike|premium|margin/i }),
    ).toBeVisible();
  });

  test('The ticket shows cash before -> after and margin after next to the confirm, and ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: no hedge ticket exists, so cash before/after, margin after and an in-dialog receipt with a repeat action are absent',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The Market desk is axe-clean, has no page-level horizontal overflow at 360 px, and Escape returns focus to the originating position.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Positions & options')).toBeVisible();

    test.fail(
      true,
      'gap: there is no position control to originate a ticket from, so Escape cannot return focus to one - it closes the Farm office itself',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /Sell / }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: the negotiation band indicator never renders the hidden reservation, at any round.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: no negotiation session or band indicator exists on the opening farm, so the never-render-the-reservation rule cannot be named; results stage 5 verifies the reservation is seeded from run seed + session id + opening day + profile spread + relationship factor and omitted from publicNegotiationSessions, the band is 0.5x-2x the engine mark, and an out-of-band settlement is refused with reopen_negotiation',
    );
    await expect(office.getByText(/band indicator/i)).toBeVisible();
    await expect(office.getByText(/private|hidden/i).first()).toBeVisible();
  });
});
