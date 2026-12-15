import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Flip-and-liquidation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's Closing bell drill. It
 * shows the final window with a buy form, a resell form, a "liquidate all"
 * verb and a two-column settlement ticket - Flipped versus Held - each with
 * cash, receivables, haircut and ending NAV. The season summary links to the
 * same ticket.
 */
const prompt = loadPrompt('testing_prompts/49-flip-and-liquidation-farmer.md');

async function openMarket(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Quick actions').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A same-window flip shows the zero-profit margin and no free gain.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Closing bell drill and no flip form, so no zero-profit margin or removed gain is shown',
    );
    await expect(office.getByText(/zero-profit margin/i)).toBeVisible();
  });

  test('The terminal haircut appears exactly once on the settlement ticket.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket, so the terminal haircut has no single line to appear on',
    );
    await expect(office.getByText(/terminal haircut/i)).toBeVisible();
  });

  test('Flipped and held NAV are shown on the same basis with no hidden uplift.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Flipped versus Held columns exist, so neither basis nor a difference row is rendered',
    );
    await expect(office.getByText('Flipped versus Held')).toBeVisible();
  });

  test('The final sale uses the engine quote, and a caller price is labelled a request.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk shows no quote/request price labels and offers no caller-price field; the settlement preview only says the engine settles',
    );
    await expect(
      office.getByText(/request - the engine quote settles/i),
    ).toBeVisible();
  });

  test('Cash, receivables and the haircut reconcile with no negative NAV leak.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ledger check showing cash, receivables and one haircut post reconciled.',
    );
    await expect(office.getByText(/receivables reconciled/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the closing ticket; the asset is named and the lot described by quantity and quote.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    const text = await office.innerText();
    expect(text, 'the market desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no closing ticket; the Market records list leads with raw record ids instead of an asset name and a lot described by quantity and quote',
    );
    await expect(office.getByText(/lot described by quantity and quote/i)).toBeVisible();
  });

  test('Quantity is whole-number and bounded by cash and lots, the caller price is a bounded currency field defaulted to the quote, and every amount carries its currency, timestamp and "quote" or "request" label; an unpublished rate reads "unavailable", not 0.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: no buy/resell form exists with bounded quantity, a caller-price currency field or per-amount currency, timestamp and quote/request labels',
    );
    await expect(office.getByText(/caller price is a request/i)).toBeVisible();
  });

  test('The preview labels the ending NAV as an estimate, and the settled ticket replaces it with the authoritative quote and final NAV.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk has a gross settlement preview but no ending-NAV estimate and no settled ticket that replaces it',
    );
    await expect(office.getByText(/ending NAV.*estimate/i)).toBeVisible();
  });

  test('Liquidation is acknowledged once (checkbox) and the ticket ends in-dialog with the Flipped/Held difference row and a ledger check.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: no liquidation verb, acknowledgement checkbox, difference row or ledger check exists.',
    );
    await expect(office.getByText(/acknowledge liquidation/i)).toBeVisible();
  });

  test('The flip form and liquidation confirmation share one shell; Escape leaves the holdings untouched, and stale/amber states are text plus icon, never colour alone.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: neither the flip form nor the liquidation confirmation exists, so there is no shared shell or stale/amber state to inspect.',
    );
    await expect(office.getByText(/stale quote badge/i)).toBeVisible();
  });

  test('At 360 px both tickets stack without breaking a currency figure across lines, and an axe scan of the closing bell drill reports no serious/critical violations.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there are no Flipped/Held tickets to stack and no Closing bell drill to scan with axe.',
    );
    await expect(office.getByText(/two stacked tickets/i)).toBeVisible();
  });

  test('A test names the behaviour: a same-window flip shows the zero-profit margin, one haircut line, and a Flipped NAV equal to Held.', async ({
    page,
  }) => {
    const office = await openMarket(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: a flip cannot be executed from the Guided Farm, so the margin, the single haircut line and the Flipped = Held NAV cannot be observed.',
    );
    await expect(office.getByText(/flipped NAV equals Held/i)).toBeVisible();
  });
});
