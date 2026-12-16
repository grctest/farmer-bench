import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flip-and-liquidation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's Closing bell drill. It
 * shows the final window with a buy form, a resell form, a "liquidate all"
 * verb and a two-column settlement ticket - Flipped versus Held - each with
 * cash, receivables, haircut and ending NAV. The season summary links to the
 * same ticket.
 *
 * Analysis (Partially supported): the normal sale path already shows an
 * engine-quote settlement ticket with a price ladder, one haircut line, a
 * ticket check and an explicit estimate-versus-settled footer, and the market
 * depth warns on margin-call liquidation; but there is no Closing bell drill,
 * no flip form, no terminal haircut post, no Flipped-versus-Held columns, no
 * stale-quote strip and no caller price labelled as a request.
 *
 * Results (prompt_results/testing-readiness/flip-and-liquidation-farmer):
 * mostly functional; findings 0 critical, 0 high, 0 medium, 2 low - the
 * zero-profit margin is an evidence assertion, not a runtime guard, and
 * roundTripNetCents does not enforce bid <= ask (F49-1), and margin plus several
 * receivable buckets settle at par in the forced basis (F49-2, documented). The
 * terminal basis is forced for non-completed outcomes, the haircut table
 * applies once per bucket (inventory 0.85, machinery 0.75, structures 0.5) and
 * settledLotPriceCents is the sale quote authority.
 */
const prompt = loadPrompt('testing_prompts/49-flip-and-liquidation-farmer.md');

/** The Market desk, where the closing bell drill would live. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  // The desk already publishes timestamped engine quotes.
  await expect(
    office.getByRole('heading', { name: 'Commodity prices' }),
  ).toBeVisible();
  await expect(office.getByText(/as of day \d+/)).toBeVisible();
  return office;
}

/** Open the guided sale wizard from the Market desk. */
async function saleWizard(page: Page): Promise<Locator> {
  const office = await marketDesk(page);
  await office.getByRole('button', { name: 'Guided sale' }).click();
  await expect(office.getByRole('heading', { name: /^Sell / })).toBeVisible();
  await expect(office.getByText('1. Lot')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A same-window flip shows the zero-profit margin and no free gain.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    await expect(office.getByText('2. Channel')).toBeVisible();
    test.fail(
      true,
      'gap: F49-1 - there is no Closing bell drill and no flip form: no same-window buy-and-resell verb exists in the catalog, so no zero-profit margin or removed gain can be shown. The margin rule (MARGIN_RULE_MAX_PROFIT_CENTS = 0) is evaluated only over validity probes, and roundTripNetCents assumes bid <= ask without enforcing it',
    );
    await expect(office.getByText(/zero-profit margin/i)).toBeVisible();
    await expect(office.getByText(/removed gain/i)).toBeVisible();
    await expect(office.getByText(/marginHeld|margin held/i)).toBeVisible();
  });

  test('The terminal haircut appears exactly once on the settlement ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    await expect(office.getByText(/engine quote/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the ordinary sale ticket has one marketing haircut line, not the terminal liquidation post - there is no settlement ticket for the close and no terminal haircut to appear once, even though the forced basis applies one haircut table per bucket',
    );
    await expect(office.getByText(/terminal haircut/i)).toBeVisible();
    await expect(office.getByText(/inventory 0\.85|0\.85/).first()).toBeVisible();
  });

  test('Flipped and held NAV are shown on the same basis with no hidden uplift.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Store or sell?')).toBeVisible();
    // Engine authority (stage-basis): both bases are computed every score and
    // published in the NAV breakdown, with every forced factor <= 1.
    const { sessionId } = await createSession(page.request);
    try {
      const nav = await submitTurn(page.request, sessionId, [
        { name: 'get_nav_breakdown', args: {} },
      ]);
      expect(nav.ok, `get_nav_breakdown answers: ${nav.code}`).toBe(true);
      const published = JSON.stringify(nav);
      expect(published, 'the holding basis is published').toMatch(/holding/i);
      expect(published, 'the forced basis is published').toMatch(/forced/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no Flipped versus Held columns exist - the season recap shows one run only, so neither basis nor a difference row is rendered',
    );
    await expect(office.getByText('Flipped versus Held')).toBeVisible();
    await expect(office.getByText(/no gap|difference/i).first()).toBeVisible();
  });

  test('The final sale uses the engine quote, and a caller price is labelled a request.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // Quotes are engine values, timestamped and explicitly not a promise.
    await expect(office.getByText(/Implied from engine quotes, not a promise/)).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk shows no quote/request price labels and offers no caller-price field - limit orders take a priceCents input with no "the engine quote settles" copy. The engine itself is authoritative: settledLotPriceCents resolves the graded quote or lot value (source lot-value | market-grade) and sale handlers echo caller price args as ignoredArgs',
    );
    await expect(
      office.getByText(/request - the engine quote settles/i),
    ).toBeVisible();
  });

  test('Cash, receivables and the haircut reconcile with no negative NAV leak.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no liquidation ledger check tying cash, receivables and one haircut post together, so a negative NAV leak cannot be seen; the engine payout is already clamped to [0, residualAssets] and the forced posting is balanced cash/capital-gains',
    );
    await expect(office.getByText(/receivables reconciled/i)).toBeVisible();
    await expect(office.getByText(/haircut post/i)).toBeVisible();
    await expect(office.getByText(/debits? .* credits?/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the closing ticket; the asset is named and the lot described by quantity and quote.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const text = await office.innerText();
    expect(text, 'the market desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no closing ticket - the Market records list leads with raw record ids instead of an asset name and a lot described by quantity and quote',
    );
    await expect(
      office.getByText(/lot described by quantity and quote/i),
    ).toBeVisible();
    await expect(office.getByText(/asset:/i).first()).toBeVisible();
  });

  test('Quantity is whole-number and bounded by cash and lots, the caller price is a bounded currency field defaulted to the quote, and every amount carries its currency, timestamp and "quote" or "request" label; an unpublished rate reads "unavailable", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    // The sale wizard already prices with the engine quote per unit.
    await expect(office.getByText(/engine quote comes from the market projection/i)).toBeVisible();
    test.fail(
      true,
      'gap: no buy/resell form exists with a bounded whole-number quantity, a caller-price currency field defaulted to the quote or per-amount quote/request labels - the sale wizard has no caller price at all',
    );
    await expect(office.getByText(/caller price is a request/i)).toBeVisible();
    await expect(office.getByText(/rate unavailable/i)).toBeVisible();
  });

  test('The preview labels the ending NAV as an estimate, and the settled ticket replaces it with the authoritative quote and final NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard reaches a settlement estimate with an explicit estimate-or-settled footer, but the Market desk has no ending-NAV estimate and no settled ticket that replaces it in place',
    );
    await expect(office.getByText(/ending NAV.*estimate/i)).toBeVisible();
    await expect(office.getByText(/settled ticket/i)).toBeVisible();
    await expect(office.getByText(/not a promise/i).first()).toBeVisible();
  });

  test('Liquidation is acknowledged once (checkbox) and the ticket ends in-dialog with the Flipped/Held difference row and a ledger check.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Store or sell?')).toBeVisible();
    test.fail(
      true,
      'gap: no liquidation verb, acknowledgement checkbox, difference row or ledger check exists - the liquidation priority panel is insolvency settlement, not a terminal market close',
    );
    await expect(
      office.getByRole('checkbox', { name: /acknowledge/i }),
    ).toBeVisible();
    await expect(office.getByText(/holdings? to liquidate/i)).toBeVisible();
    await expect(office.getByText(/haircut rate/i)).toBeVisible();
  });

  test('The flip form and liquidation confirmation share one shell; Escape leaves the holdings untouched, and stale/amber states are text plus icon, never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByRole('heading', { name: /^Sell / })).toBeVisible();
    // The sale wizard closes with its own Close control.
    await office.getByRole('button', { name: 'Close' }).click();
    await expect(office.getByRole('heading', { name: /^Sell / })).toBeHidden();
    test.fail(
      true,
      'gap: neither the flip form nor the liquidation confirmation exists, so there is no shared shell, no Escape-to-holdings path and no stale/amber state to inspect',
    );
    await expect(office.getByText(/stale quote badge/i)).toBeVisible();
  });

  test('At 360 px both tickets stack without breaking a currency figure across lines, and an axe scan of the closing bell drill reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no Flipped/Held tickets to stack and no Closing bell drill to scan with axe; only the Market desk can be measured',
    );
    await expect(office.getByText(/two stacked tickets/i)).toBeVisible();
  });

  test('A test names the behaviour: a same-window flip shows the zero-profit margin, one haircut line, and a Flipped NAV equal to Held.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    await expect(office.getByText('1. Lot')).toBeVisible();
    test.fail(
      true,
      'gap: F49-1 - a flip cannot be executed from the Guided Farm, so the margin, the single haircut line and the Flipped = Held NAV cannot be observed; the margin rule is only a validity probe',
    );
    await expect(office.getByText(/flipped NAV equals Held/i)).toBeVisible();
    await expect(office.getByText(/one haircut line/i)).toBeVisible();
  });
});
