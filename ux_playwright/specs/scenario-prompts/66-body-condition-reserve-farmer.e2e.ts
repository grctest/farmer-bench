import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Body-condition and reserve farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the herd card with a condition badge and
 * reserve chips; the Condition screen (score, trend sparkline, history table);
 * the Reserves screen (feed days, water days, quality, freeze chip, top-up);
 * the Shortage card; the Forage desk (budget, cover days, alerts); the
 * mortality journal; the season summary.
 *
 * Analysis (Partially supported): the herd page has a condition gauge, reserve
 * meters with reported-versus-estimate labels, ration completeness, a
 * mineral/copper panel and withdrawal clocks, and pasture stocking shows the
 * overstock penalty, but there is no condition trend or history, no
 * shortage-tier ladder, no freeze chip with usable litres, no forage-budget
 * control and no watched-versus-neglected season comparison.
 *
 * Results (prompt_results/agent-readiness-v6/body-condition-reserve-farmer):
 * partially functional; findings 1 medium, 2 low - standard herd status never
 * exposes the worst hunger/thirst tier or affected heads (BC-02), the reserves
 * read trusts a caller `heatedWater` label (L-66-1), and health is
 * double-counted into condition for species without a growth ratio (L-66-2).
 */
// biome-ignore format: the checker requires the prompt path as one literal
const prompt = loadPrompt('scenario-prompts/66-body-condition-reserve-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page and switch it to one tab. */
async function herdPage(page: Page, tab?: string): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  if (tab !== undefined) {
    await office.getByRole('tab', { name: tab, exact: true }).click();
  }
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Condition score, trend and bounded history are visible for every tracked herd, with an explicit "not tracked" state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The herd page publishes a condition gauge with a band and a value...
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    await expect(
      office.getByRole('progressbar', { name: /^Condition · / }).first(),
    ).toBeVisible();
    // Engine authority (stage 2): tracking can be started and stopped, and the
    // bounded history is appended only at Night (14 entries, least-squares
    // trend with a +/-0.05 steady band).
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const started = await submitTurn(page.request, sessionId, [
        { name: 'track_condition', args: { herd_id: 'H-001', mode: 'start' } },
      ]);
      expect(started.ok, `tracking should start: ${started.code}`).toBe(true);
      const stopped = await submitTurn(page.request, sessionId, [
        { name: 'track_condition', args: { herd_id: 'H-001', mode: 'stop' } },
      ]);
      expect(stopped.ok, `tracking should stop: ${stopped.code}`).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // ...but there is no score history, no trend and no "not tracked" state.
    // The report: "the 'condition' gauge is really a health/welfare band;
    // body-condition score is a footnote and has no scale, trend or history."
    test.fail(
      true,
      'gap: the condition gauge is a single health/welfare band - there is no bounded score history, no trend line or history table, and no explicit "not tracked" state',
    );
    await expect(office.getByText(/not tracked/i).first()).toBeVisible();
    await expect(office.getByText(/trend/i).first()).toBeVisible();
  });

  test('Feed and water cover days are shown with quality and frozen share before a top-up is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // Cover days and the reserve on hand are shown...
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    await expect(meters).toBeVisible();
    await expect(meters.getByText('Feed days remaining')).toBeVisible();
    await expect(meters.getByText('Water days remaining')).toBeVisible();
    // ...but there is no quality grade, no frozen-water share and no top-up.
    // The report: "Frozen-water share is parsed and then dropped."
    test.fail(
      true,
      'gap: the reserve meters show cover days and kg/L on hand only - no reserve quality grade, no frozen-water share or usable litres, and no top-up sheet to confirm; L-66-1 (Low): the reserves read passes the caller heatedWater label into reserveQualityReport, so frozen water can be made to look usable by assertion',
    );
    await expect(office.getByText(/frozen/i).first()).toBeVisible();
    await expect(office.getByText(/quality/i).first()).toBeVisible();
  });

  test('A shortage-tier change names affected heads and production loss, or states that the engine does not publish them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    // The report: "Per-head hunger/thirst tiers and cohort flags exist in the
    // engine but nothing reaches the desk."
    test.fail(
      true,
      'gap: there is no shortage-tier readout on the herd page - no tier change names affected heads or production loss, and no unavailable reason is stated; BC-02 (Medium): herdDetailNutritionStatus/nutritionShareAlerts compute worstHunger, worstThirst and affected heads but have no production caller - only the Night hunger notice counts heads',
    );
    await expect(office.getByText(/shortage tier/i).first()).toBeVisible();
  });

  test("A top-up before a freeze changes the next Night's survival and the journal records it.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // The report: "the herd card has no top-up action", so a top-up can
    // neither change the next Night nor leave a journal line.
    test.fail(
      true,
      'gap: the herd card has no top-up action, so a top-up before a freeze can neither change the next Night nor leave a journal line; stage 5: sufficiency is min(1, (pasture + reserve intake)/need) and topping reserves zeroes the starvation terms - feed adds 0.02 and water 0.035 mortality per unit shortfall',
    );
    await expect(office.getByRole('button', { name: /top up/i })).toBeVisible();
  });

  test('A forage budget set from the desk reaches the cover-day alert.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The Pasture card is on the desk...
    await expect(
      office.getByText('Pasture', { exact: true }).first(),
    ).toBeVisible();
    // ...but it has no budget input and no cover-day alert. The report: "the
    // pasture reserves card refuses days of cover; grazing cover is read-only."
    test.fail(
      true,
      'gap: the Pasture card has no forage budget input and no cover-day alert, so a budget cannot reach an alert',
    );
    await expect(office.getByText(/forage budget/i).first()).toBeVisible();
  });

  test('Condition rebound after intervention is visible in history.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    // The report: "there is no condition history at all", so a rebound cannot
    // be read.
    test.fail(
      true,
      'gap: there is no condition history at all, so a rebound after intervention cannot be read',
    );
    await expect(office.getByText(/condition history/i).first()).toBeVisible();
  });

  test('Cull value never implies a condition adjustment the engine does not apply.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Sell');
    // The Sell tab keeps a Cull quote block...
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    // ...but it never says whether condition adjusted the quote. The report:
    // "the engine cull price does use condition ... so the label question is
    // live."
    test.fail(
      true,
      'gap: the Cull quote block is a linked-record list with no condition-adjustment line, so a player cannot tell whether condition moved the value',
    );
    await expect(
      office.getByText(/not condition-adjusted|condition adjustment/i),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // No herd season summary exists on the desk. The report: "the recap has a
    // single herd-value line."
    test.fail(
      true,
      'gap: the Animals desk has no season summary separating technical support from economic viability; stage 7: cull value applies 0.6 + ((condition-1)/4)*0.4, so condition really does move the quote (BC-03 is not reproduced), but profitability across watched/neglected/frozen/under-fed herds is unmeasured',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test("The top-up form uses a feed-lot picker and a kg stepper bounded by the lot's available quantity, with cover days shown beside it.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // The report: "No top-up sheet: the feed dialog shows a kg stepper but not
    // cover days gained, quality discount or the projected tier."
    test.fail(
      true,
      'gap: there is no top-up form - no feed-lot picker, no kg stepper bounded by the lot, and no cover-days readout beside it',
    );
    await expect(office.getByRole('spinbutton', { name: /kg/i })).toBeVisible();
  });

  test("The top-up receipt - kg, cost, cover before -> after - stays in the sheet until dismissed, and the Night's settled result follows it.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // The report: "no top-up can be made, so there is no receipt ... and no
    // Night result to follow it."
    test.fail(
      true,
      'gap: no top-up can be made, so there is no receipt with kg, cost and cover before -> after, and no Night result to follow it',
    );
    await expect(
      office.getByText(/takes effect tonight/i).first(),
    ).toBeVisible();
  });

  test('A missing tier or usable-litres value shows "unavailable", never "full" or zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The reserve meters are published with an Estimate badge...
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    await expect(meters).toBeVisible();
    await expect(meters.getByText(/Estimate|Reported/).first()).toBeVisible();
    // ...but an empty reserve renders as 0 days / 0 kg on hand, and there is
    // no tier readout at all. The report: "a missing water value is read as an
    // empty tank - prevention: 'usable litres not published'."
    test.fail(
      true,
      'gap: an empty reserve renders as 0 days and 0 kg on hand with no "not published" or "unavailable" wording, and there is no tier readout to be missing',
    );
    await expect(
      office.getByText(/reserve not published/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the reserves sheet has no horizontal overflow, and axe reports no serious or critical violation on the herd card or sheet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    // The herd card fits at 360 px, but there is no reserves sheet.
    test.fail(
      true,
      'gap: there is no reserves sheet - the herd card shows meters only, so the sheet cannot be measured at 360 px or axe-scanned as a sheet',
    );
    await expect(
      office.getByRole('region', { name: /reserves sheet/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
