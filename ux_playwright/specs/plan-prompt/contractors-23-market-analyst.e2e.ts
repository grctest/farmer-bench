import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * The market analyst - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's "Need a read?" card, the
 * Today card before a big sale, and the inbox when a report is delivered.
 *
 * Analysis (Partially supported): the analyst is a real, priced advice source
 * and the Market desk already shows settled prices, closing trends, seasonal
 * bands, futures carry with a store-or-sell read, buyer standing, contracts
 * and settlement receipts, but there is no analyst card, no request dialog
 * that states the fee, owner-hours and one-day lag, no report reader with a
 * confidence band and a fee line, and no marketing journal that compares the
 * advice with what the sale actually paid.
 *
 * Results (prompt_results/entity-readiness/contractors/market-analyst):
 * partially functional; findings 1 high, 3 low - five of the seven advice
 * topics (basis, HTA, options, supply shock, buyer reputation) cannot change
 * any settlement (MA-01), the tool description advertises contract-rail
 * consumption that does not exist (MA-02) and the fee is non-refundable if the
 * delivered signal is unusable (MA-03).
 */
const prompt = loadPrompt('plan-prompt/contractors-23-market-analyst.md');

/** The Market desk inside the Farm office. */
async function marketDesk(page: Page) {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Price board' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare the paid analyst with the free sources on cost, wait and usefulness.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The only comparison today is the Info source table.
    await office.getByRole('button', { name: 'Info', exact: true }).click();
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Source catalog')).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Accuracy' }),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Cost' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Lag' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no advisor comparison tray - no side-by-side cards, no "what you get" line per source, and no request from the card. The published analyst row is accuracy 0.60, bias 0.10, 50,000c fee, 1-day lag, 0.25 owner-hours and no seller conflict',
    );
    await expect(
      office.getByRole('region', { name: /Advisors/ }),
    ).toBeVisible();
  });

  test('The fee and the one-day lag are shown before the request and charged exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Store or sell?' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: get_advice is the generic form (topic, free-text source id, signalRef); the $500 fee, the 0.25 owner-hours, the one-day lag and the 3-day freshness window are only discovered after the read. The fee posts once per source/topic/subject/day request key, and MA-03 makes it non-refundable if the delivered signal is unusable',
    );
    await expect(office.getByText(/\$500/)).toBeVisible();
    await expect(office.getByText(/0\.25 owner-hours/)).toBeVisible();
  });

  test('The report is clearly a forecast with a confidence band, not a guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    test.fail(
      true,
      'gap: no delivered report renders a confidence band as words plus a range, and there is no "what this does not guarantee" footer; the 0.60-accuracy observation carries an error band but is only an inbox card',
    );
    // When a futures curve exists, the store-or-sell read says it is not a promise.
    await expect(
      office.getByText(/Implied from engine quotes, not a promise\./).first(),
    ).toBeVisible();
    await expect(office.getByText(/likely between/i).first()).toBeVisible();
  });

  test('A stale report cannot be applied, and the UI offers a fresh request.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Store or sell?' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the apply path does not exist, so nothing can be disabled; the stale language lives only on a pinned marketing signal and there is no "request a fresh read" action. The engine refuses a stale signal ref with STALE_ADVICE after the 3-day freshness window',
    );
    await expect(office.getByText(/stale/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /fresh read|request again/i }),
    ).toBeVisible();
  });

  test('Advice that cannot change a settlement is labeled as information only.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: the tool returns advisoryOnly and decisionUsable, but no surface prints them, so a read that cannot change a settlement looks like one that can. MA-01: only the price topic yields a non-unit sale multiplier (capped at 100 bps); basis, HTA, options, supply shock and buyer reputation have no settlement consumer',
    );
    await expect(office.getByText(/information only/i)).toBeVisible();
  });

  test('The marketing journal shows whether the advice beat the price at request time.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Market records' })).toBeVisible();
    test.fail(
      true,
      'gap: no journal joins an advice read to the sale it informed - the advice outcome exists in the engine but no row compares advice with the price at request or at sale (the request-day price is preserved in the read for exactly this comparison)',
    );
    await expect(office.getByText(/at request/i).first()).toBeVisible();
    await expect(office.getByText(/difference/i).first()).toBeVisible();
  });

  test('Buyer reputation explains what it changes.', async ({ page }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: buyer standing is a band and a number with no explainer of what it changes about price or terms, and no card says how it was earned. MA-04: the buyer-reputation topic only reports the persisted band and buying advice never moves standing',
    );
    await expect(office.getByText(/price multiplier/i).first()).toBeVisible();
  });

  test('No raw tool name, report id or JSON appears on the desk; lots and sources have human names.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    test.fail(
      true,
      'gap: sources are title-cased ids and lots are shown by id in mono, so not every source and lot has a human name in the advisor flow',
    );
    await plainLanguage(page);
    await expect(
      page.getByText(/Market analyst/i).first(),
    ).toBeVisible();
  });

  test('The request control states the fee and owner-hours in its own label, not in a tooltip.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: no request control exists that carries the fee and owner-hours in its accessible name',
    );
    await expect(
      office.getByRole('button', { name: /Request.*\$500.*0\.25 owner-hours/ }),
    ).toBeVisible();
  });

  test('Every price shows cents and a per-unit label, and the confidence band is words plus a range.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The price board publishes dollar prices with cents.
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no confidence band is rendered as words plus a range - only a lone value or percentage appears in the advice data',
    );
    await expect(office.getByText(/likely between/i).first()).toBeVisible();
  });

  test('The report arrives with the fee line and the freshness date together, and a stale report cannot be applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no report reader page, so the fee line and freshness date are never seen together and no apply button exists to disable',
    );
    await expect(office.getByText(/Fee charged:/)).toBeVisible();
    await expect(office.getByText(/fresh, \d+ days? left/)).toBeVisible();
  });

  test('A 360 px render of the report reader has no horizontal overflow, and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no report reader to render at 360 px; only the Market desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/confidence/i)
        .first(),
    ).toBeVisible();
  });
});
