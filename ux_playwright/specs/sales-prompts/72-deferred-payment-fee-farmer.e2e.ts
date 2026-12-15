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
    await expect(office).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the Market desk has no Grain Offers card with cash and deferred columns',
    );
    await expect(office.getByText(/deferred/i)).toBeVisible();
  });

  test('The fee is itemized (bushels, days, rate) before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no storage-fee breakdown shows bushels, days and the per-bushel rate before acceptance',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: booking a deferred sale is not possible, and no net receivable, due day or buyer standing is shown together',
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
      'gap: there is no read-only fee field or "set by the published schedule" message',
    );
    await expect(office.getByText(/published schedule|fixed/i)).toBeVisible();
  });

  test('The buyer-default haircut is explained with its amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no default-risk warning or haircut amount is shown on the buyer or offer surface',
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
      'gap: no receivable can be booked or collected, so the journal has no collection line',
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
      'gap: there is no withdrawn or rebooked deferral state with an explanation',
    );
    await expect(office.getByText(/withdrawn|rebooked/i)).toBeVisible();
  });

  test('The receivables ledger and collection calendar agree.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no receivables ledger and no collection calendar to agree with each other',
    );
    await expect(office.getByText(/receivables/i)).toBeVisible();
    await expect(office.getByText(/collection calendar/i)).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the offer sheet; the offer is described by outlet, term and net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no offer sheet, and offers are not described by outlet, term and net',
    );
    await expect(office.getByText(/outlet/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: quantity caps at the lot, the fee shows $/bu-day and total, and the net carries $.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no quantity or fee input, so no cap, $/bu-day rate or net total is rendered',
    );
    await expect(office.getByText(/\/bu/i)).toBeVisible();
  });

  test('Current state sits beside the choice: buyer standing, due day and the cash-versus-deferred difference are visible before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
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
      'gap: there is no deferred-offer acceptance receipt with gross, fee and net, and no receivable row for collection to close',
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
