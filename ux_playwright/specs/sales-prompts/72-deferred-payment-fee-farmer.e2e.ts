import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Deferred payment and storage fees - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Grain Offers" card with cash and deferred
 * columns, a Receivables panel, and a Collection calendar.
 *
 * Analysis (Partially supported): the engine already supports a deferred-pay
 * marketing contract with a payment day, books the delivered value as a buyer
 * receivable, collects it on the due day, applies a published 50% haircut on a
 * buyer default and publishes each receivable with its buyer and due day; but
 * there is no cash-versus-deferred offer comparison, the calibrated
 * per-bushel storage fee is defined and never charged, the payment day is a
 * raw optional argument, and the collection calendar labels a contract payment
 * as a loan payment.
 *
 * Results (prompt_results/agent-sales-readiness-v2/deferred-payment-fee-farmer):
 * partially functional; findings 0 critical, 2 high, 3 medium, 2 low - the
 * deferred contract, receivable and single Evening collection are real, but
 * F-72-01 leaves the storage fee with no caller, F-72-02 makes buyer default
 * unreachable, F-72-03 gives the deferral no price and F-72-07 collects in the
 * Evening with a silent payment-year shift.
 */
const prompt = loadPrompt('sales-prompts/72-deferred-payment-fee-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare cash versus deferred and understand the fee without JSON or tool names.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: deferred_pay is only a contract type inside the generic signing tool - the Market desk shows spot prices and a futures curve but no cash-versus-deferred offer card; F-72-03 prices the deferral like plain spot',
    );
    await expect(office.getByText(/deferred/i).first()).toBeVisible();
  });

  test('The fee is itemized (bushels, days, rate) before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: deferredPayStorageFeeCents is calibrated against a published band but has no production caller, so no storage-fee breakdown of bushels, days and rate exists before acceptance (F-72-01)',
    );
    await expect(office.getByText(/per bushel/i)).toBeVisible();
    await expect(office.getByText(/days/i).first()).toBeVisible();
  });

  test('The net receivable, due day and buyer standing are visible at booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Buyer standing is a real desk view, even without a deferred offer.
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no deferred offer can be booked, and the receivable, due day and buyer standing are never shown together - standing is a farm-wide card, not per offer; F-72-04 carries the receivable at par with no derived exposure',
    );
    await expect(office.getByText(/net receivable/i)).toBeVisible();
    await expect(office.getByText(/due day/i)).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('A player-entered fee has no effect, and the UI says the schedule is fixed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no read-only fee field and no "the schedule is fixed" message, because the fee is never charged at all',
    );
    await expect(office.getByText(/published schedule|fixed/i)).toBeVisible();
  });

  test('The buyer-default haircut is explained with its amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 50% haircut is engine truth and appears only after a default - the offer never warns "this buyer has a poor history - a default would cost you 50%" and the buyer card says payment history is not persisted; F-72-02 shows nothing writes the buyer_default marker, so the haircut is unreachable',
    );
    await expect(office.getByText(/haircut/i)).toBeVisible();
  });

  test('Collection posts cash exactly once on the due day and is visible in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: collection is engine-side and the receivable row closes silently - no deferred sale can be booked from the UI, so the journal has no collection line; F-72-07 collects in the Evening and shifts the payment year silently',
    );
    await expect(turns.getByText(/collection|receivable/i)).toBeVisible();
  });

  test('A withdrawn or rebooked sale fails closed and is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no withdrawn or rebooked deferral state with an explanation on the desk',
    );
    await expect(office.getByText(/withdrawn|rebooked/i)).toBeVisible();
  });

  test('The receivables ledger and collection calendar agree.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no receivables ledger with a risk chip and no collection calendar grouped by buyer; the finance calendar mislabels a contract_payment as a loan payment',
    );
    await expect(office.getByText(/receivables/i).first()).toBeVisible();
    await expect(office.getByText(/collection calendar/i)).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the offer sheet; the offer is described by outlet, term and net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no offer sheet, and lots/outlets are raw ids in the price board rather than pickers labelled by outlet, term and net',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/outlet/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: quantity caps at the lot, the fee shows $/bu-day and total, and the net carries $.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The price board already prints dollars with the quote's unit.
    await expect(office.getByText(/\$[\d,]+\.\d{2}/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the contract form has no lot default or cap and no fee input, so no $/bu-day rate or net total is rendered; F-72-05 signs a contract without reserving the crop quantity',
    );
    await expect(office.getByText(/\/bu/i)).toBeVisible();
  });

  test('Current state sits beside the choice: buyer standing, due day and the cash-versus-deferred difference are visible before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no offer sheet shows buyer standing, due day and the cash-versus-deferred difference together',
    );
    await expect(office.getByText(/difference/i)).toBeVisible();
  });

  test('Accepting a deferred offer ends in an in-dialog receipt with gross, fee and net, and collection closes the same row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt prints up to four *Cents keys with no fee line or risk line, and there is no receivable row for collection to close',
    );
    await expect(office.getByText(/gross/i)).toBeVisible();
  });

  test('A 360 px render of the offers card and offer sheet has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no offers card or offer sheet to render at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/grain offers/i)).toBeVisible();
  });
});
