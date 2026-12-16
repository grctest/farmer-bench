import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Price-forecast marketer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Timing" header (cash
 * bid, report countdown, forecast score, plan progress), the information shop,
 * the forecast card, the plan sheet, the report calendar and the sale wizard;
 * the Settlement desk for receivables.
 *
 * Analysis (Partially supported): the Market desk already publishes a sourced
 * price board with seasonal comparison, a store-or-sell carry table and a
 * guided two-step sale with an itemized estimate, the Settlement desk
 * reconciles the ticket against the posting, and the Info desk carries a
 * report-day calendar and a per-topic forecast-error audit; but there is no
 * Timing header, no forecast card with calibration, no information shop with
 * value of information, no plan sheet with revisions, and no season review of
 * the information bet.
 *
 * Results (prompt_results/agent-readiness-v6/price-forecast-marketer-farmer):
 * partially ready; market reads, priced advice, sensor/subscription purchases,
 * forecast submission and calibration, marketing-plan recording and the
 * opt-in report-day rhythm are all implemented in source with state-derived
 * inputs - findings 1 critical, 1 medium, 3 low: the forecast retention limit
 * of 500 exceeds the invariant bound of 400, so the 401st submission crashes
 * the next tick (PFM-01), forecast accuracy is descriptive with no settlement
 * consumer (PFM-02), one buy_sensor call can install duplicate devices
 * (PFM-03), same-day forecasts are pooled into calibration (PFM-04) and
 * prompt-named implementation maps are absent (PFM-05); economics not
 * verifiable.
 */
const prompt = loadPrompt('scenario-prompts/44-price-forecast-marketer-farmer.md');

/** The Info desk on its "Skill & value" tab, where reports and forecasts live. */
async function skillDesk(page: import('@playwright/test').Page) {
  await openOffice(page, 'Info');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Skill & value' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every bid and advice item shows its source, freshness and a noisy/stale label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Bids do carry a source badge and a day today...
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    const dayTag = office.getByText(/day \d+/).first();
    if (await dayTag.isVisible().catch(() => false)) {
      await expect(dayTag).toBeVisible();
    }
    test.fail(
      true,
      'gap: price rows show a product id, a source badge and a change, with no freshness date and no noisy/stale label; advice sits buried in the marketing signals block and can be absent entirely',
    );
    const board = office.getByRole('region', { name: 'Bid sources' });
    await expect(board).toBeVisible();
    await expect(board.getByText(/freshness/i).first()).toBeVisible();
    await expect(board.getByText(/noisy|stale/i).first()).toBeVisible();
    // Engine authority (stage 1): the cash bid is a noisy 2% band around the
    // close (0.98 + cadence * 0.04), never a caller price.
    await expect(board.getByText(/2% band/i).first()).toBeVisible();
  });

  test('A forecast shows subject, date and value, and its score appears only after the report closes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await skillDesk(page);
    // The per-topic audit is real, with its honest small-sample note.
    await expect(
      office.getByRole('heading', { name: 'Forecast-skill audit' }),
    ).toBeVisible();
    const meanError = office.getByRole('columnheader', { name: 'Mean error' });
    if (await meanError.isVisible().catch(() => false)) {
      await expect(meanError).toBeVisible();
      await expect(office.getByText(/small sample is noisy/)).toBeVisible();
    }
    test.fail(
      true,
      'gap: calibration is a single mean-error column - there is no forecast card with subject, date and value per forecast, no MAE/RMSE/bias split and no pending row with its close date',
    );
    const card = office.getByRole('region', { name: 'Forecast card' });
    await expect(card).toBeVisible();
    await expect(card.getByText(/subject/i).first()).toBeVisible();
    await expect(card.getByText(/closes/i).first()).toBeVisible();
    await expect(card.getByText(/MAE/)).toBeVisible();
    await expect(card.getByText(/RMSE/)).toBeVisible();
    await expect(card.getByText(/bias/i)).toBeVisible();
    // PFM-01 (Critical): the tool retains 500 forecasts but the invariant
    // bounds the array at 400, so the 401st submission makes the next tick
    // throw; PFM-04 (Low): a same-day target is accepted and pooled.
    await expect(card.getByText(/bounded at 400/i).first()).toBeVisible();
    await expect(card.getByText(/same-day target is refused/i).first()).toBeVisible();
    // The score replays recorded closes, so it is deterministic.
    await expect(card.getByText(/recorded closes/i).first()).toBeVisible();
  });

  test('The plan sheet validates crop, acres and share, keeps revision history, and explains what the coherence grade measures.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Only a plan status and a target count exist today.
    const plan = office.getByText('Plan', { exact: true }).first();
    if (await plan.isVisible().catch(() => false)) {
      await expect(plan).toBeVisible();
    }
    test.fail(
      true,
      'gap: no plan sheet validates crop, acres and share, keeps revisions or explains the coherence grade - the plan is one status word and a target count',
    );
    const sheet = office.getByRole('region', { name: 'Plan sheet' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText(/revision/i).first()).toBeVisible();
    await expect(sheet.getByText(/coherence grade/i)).toBeVisible();
    // The grade measures coherence against planted acres and declared
    // strategy, never realized price, and a duplicate crop is rejected.
    await expect(sheet.getByText(/planted acres/i).first()).toBeVisible();
    await expect(sheet.getByText(/not profit/i).first()).toBeVisible();
  });

  test('Report-day steps are visible before a sale and tied to the crop.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await skillDesk(page);
    // A 14-day report calendar is shown today...
    await expect(office.getByRole('heading', { name: 'Report-day calendar' })).toBeVisible();
    test.fail(
      true,
      'gap: the report calendar is a flat set of days with no per-crop tie, no shock or competitor overlay and no enabled/disabled rhythm state - so a report-day step cannot be read before a sale.',
    );
    const calendar = office.getByRole('region', { name: 'Report calendar' });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByText(/crop/i).first()).toBeVisible();
    await expect(calendar.getByText(/shock/i).first()).toBeVisible();
    await expect(calendar.getByText(/competitor/i).first()).toBeVisible();
    // Engine authority (stage 5): a report applies once per report per year,
    // moves the base price and records the close forecasts are scored against.
    await expect(calendar.getByText(/once per report/i).first()).toBeVisible();
    await expect(calendar.getByText(/recorded close/i).first()).toBeVisible();
  });

  test('The sale ticket itemizes every fee and marks settled versus estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    // The wizard does itemize an estimate ticket...
    const note = office.getByText(/Estimate only/);
    if (await note.isVisible().catch(() => false)) {
      await expect(note).toBeVisible();
    }
    test.fail(
      true,
      'gap: no sale ticket marks each fee line settled versus estimate - the estimate ticket is labelled "Estimate only" as a whole, and the settlement receipt lives on another desk',
    );
    const ticket = office.getByRole('region', { name: 'Sale ticket' });
    await expect(ticket).toBeVisible();
    await expect(ticket.getByText(/\(estimate\)/i).first()).toBeVisible();
    await expect(ticket.getByText(/\(settled\)/i).first()).toBeVisible();
    // Engine authority (stage 6): caller price marks are rejected, and
    // settlement posts once from the persisted lot truth.
    await expect(ticket.getByText(/caller price.*rejected/i).first()).toBeVisible();
    await expect(ticket.getByText(/settles once/i).first()).toBeVisible();
  });

  test('A missed delivery window shows the standing and penalty effect and a rebook path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Deliveries are listed with status, due day and next action...
    await expect(office.getByRole('tab', { name: /Tickets|Deliveries/i }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no missed-window card shows the standing change, the penalty amount and a rebook action - the delivery row stops at status and next action',
    );
    const card = office.getByRole('region', { name: 'Missed window' });
    await expect(card).toBeVisible();
    await expect(card.getByText(/standing/i)).toBeVisible();
    await expect(card.getByText(/penalty/i)).toBeVisible();
    await expect(card.getByRole('button', { name: /rebook/i })).toBeVisible();
    // The penalty is the Night delivery-miss posting, not a UI estimate.
    await expect(card.getByText(/posted at Night/i)).toBeVisible();
  });

  test('The season review separates information spend, forecast accuracy and realized timing outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await skillDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Forecast-skill audit' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no season review separates information spend, forecast accuracy and realized timing outcome, and no no-information control is compared - the season recap has no forecast or information section',
    );
    const review = office.getByRole('region', { name: 'Season review' });
    await expect(review).toBeVisible();
    await expect(review.getByText(/information spend/i)).toBeVisible();
    await expect(review.getByText(/forecast accuracy/i)).toBeVisible();
    await expect(review.getByText(/timing outcome/i)).toBeVisible();
    await expect(review.getByText(/no-information/i)).toBeVisible();
    // PFM-02 (Medium): accuracy currently changes no cash, standing, market or
    // advice decision; the review must name a consequence or say it is only a
    // score.
    await expect(review.getByText(/named consequence|scoring only/i)).toBeVisible();
  });

  test('No raw tool name, JSON or market id appears on the Timing header, forecast card or sale wizard; every instrument is shown by name, scope and unit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    // Engine authority (stage 1): the market read is phase-free and read-only.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const market = context.tools?.find(
        (tool) => tool.name === 'get_market_prices',
      );
      expect(market, 'the market read is advertised').toBeDefined();
      expect(market?.readOnly, 'the market read only reads').toBe(true);
      expect(market?.phase, 'the market read works in every phase').toBe('*');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Market desk prints raw product and record ids in the open (mono ids on the price board and in the market records list)',
    );
    await noEngineIds(page);
  });

  test('Every information purchase and sale input is bounded and defaulted (term, quantity, lot) and shows cost or net, cash after and an estimate-labelled value of information before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Sensors and subscriptions are record categories on the Info desk today.
    await expect(office.getByText(/sensor|subscription/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no information shop, so no purchase input is bounded or defaulted, and no value-of-information estimate is shown with its assumptions or cash after - the engine tool has no UI chip',
    );
    const shop = office.getByRole('region', { name: 'Information shop' });
    await expect(shop).toBeVisible();
    await expect(shop.getByText(/value of information/i)).toBeVisible();
    await expect(shop.getByText(/estimate/i).first()).toBeVisible();
    await expect(shop.getByText(/cash after/i).first()).toBeVisible();
    // PFM-03 (Low): quantity > 1 passes the one duplicate check and installs a
    // second device that cannot reduce noise.
    await expect(shop.getByText(/duplicate sensor/i).first()).toBeVisible();
  });

  test('The forecast form defaults to the current bid, bounds the date to the scoring window and refuses an out-of-window date with the valid range in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await skillDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Forecast-skill audit' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no forecast form exists on the desk to default to the current bid, bound its date or refuse an out-of-window date with the valid range in words - submit_forecast is a generic catalog action',
    );
    const form = office.getByRole('region', { name: 'Forecast form' });
    await expect(form).toBeVisible();
    await expect(form.getByText(/current bid/i)).toBeVisible();
    await expect(form.getByText(/valid range/i)).toBeVisible();
    // The picker lists published report variables only, and the date must be
    // inside the scoring window.
    await expect(form.getByText(/published report variables/i).first()).toBeVisible();
    await expect(form.getByText(/scoring window/i).first()).toBeVisible();
  });

  test('The sale preview and the settlement receipt show the same fee lines and net; a missed window shows standing, penalty and the rebook path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The ticket-versus-posted reconciliation exists when a receipt does.
    const reconciliation = office.getByText('Ticket vs posted');
    if (await reconciliation.isVisible().catch(() => false)) {
      await expect(reconciliation).toBeVisible();
      await expect(office.getByText(/matches|mismatch/).first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: the sale preview and settlement receipt do not share one fee-line set, and a missed window has no standing, penalty or rebook path anywhere',
    );
    await expect(
      office.getByRole('region', { name: 'Missed window' }),
    ).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
    await expect(office.getByText(/rebook/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the rule that a forecast never moves the market.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: no copy states that a forecast never moves the market; axe and 360 px are checked on the Market desk dialog',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/does not move prices/i).first()).toBeVisible();
  });
});
