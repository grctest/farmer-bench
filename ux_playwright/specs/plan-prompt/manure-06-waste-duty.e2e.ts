import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  noRawCodes,
} from '../../support/probes.ts';

/**
 * Waste duty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Waste duties card in the Manure hub with a
 * weekly board; an urgent dead-stock banner when it appears; an inbox notice
 * for a compliance letter.
 *
 * Analysis (Partially supported): the Manure hub's Waste duties board already
 * sorts overdue, due-soon and clear rows out of the generic deadline and alert
 * stream, shows rider cover, groups penalties by year and puts a Respond button
 * on notices; but the eleven duty kinds, their intervals and their published
 * costs never reach the board (it says so inline), the dead-stock 24-72 hour
 * clock is a generic "Disposal" slice on the Market desk, the notice countdown
 * and per-day fine are not shown, and the rider opens a raw whole-cents form
 * with no premium quote.
 *
 * Results (prompt_results/entity-readiness/manure/waste-duty): partially
 * functional; seed 42, realism_v1, 365 days, runtime not re-probed; 4 stages
 * fully functional and 5 partial (1, 4, 5, 8, 9); findings 1 high, 3 medium,
 * 3 low - the pollution-rider cap is never consumed (WD-01), the Night
 * dead-stock check hardcodes the 48 h severity (WD-02), land return has no
 * spreader capacity or cost (WD-03) and one liability has two settlement
 * authorities (WD-04).
 */
const prompt = loadPrompt('plan-prompt/manure-06-waste-duty.md');

/** Open the Manure hub, whose Waste duties board heads the desk. */
async function wasteBoard(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Manure');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Manure desk' }),
  ).toBeVisible();
  await expect(office.getByText('Waste duties')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see all duties, their due dates and their consequences.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    // The urgency ladder is already a worded counter set.
    await expect(office.getByText(/Overdue: \d+/)).toBeVisible();
    await expect(office.getByText(/Due soon: \d+/)).toBeVisible();
    await expect(office.getByText(/Clear: \d+/)).toBeVisible();
    // Engine authority (stages 1 and 7): get_waste_status publishes the due
    // day, the collection day and which authority produced it.
    const { sessionId } = await createSession(page.request);
    try {
      const waste = await submitTurn(page.request, sessionId, [
        { name: 'get_waste_status', args: {} },
      ]);
      expect(waste.ok, `get_waste_status answers: ${waste.code}`).toBe(true);
      const published = JSON.stringify(waste);
      expect(published, 'the collection day is published').toMatch(/collection/i);
      expect(published, 'the due state is published').toMatch(/due/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the eleven duty kinds, their intervals and costs never reach the board - it says inline "Interval, last done, cost and penalty: not published for this duty" (manure-desk.tsx:1063-1066)',
    );
    await expect(office.getByText(/penalty: \$\d+/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A weekly collection can be scheduled and its receipt appears in the ledger.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    // Engine authority (stage 1): the collection tool exists and is the same
    // one the Night cadence charges.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the collection tool exists').toContain('collect_waste');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: collection has no home on the board - collect_waste is one of fourteen quick-action buttons and the next pickup day from get_waste_status is never shown, with no pickup receipt',
    );
    await expect(
      office.getByRole('button', { name: /Schedule collection/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The dead-stock window is urgent, visible and recoverable.', async ({
    page,
  }) => {
    await wasteBoard(page);
    test.fail(
      true,
      'gap: the dead-stock clock is in the wrong room - the engine publishes deadlineHours, daysSinceDeath and disposed (observe-views.ts:1581-1603), but the player meets them as an untyped EngineSlice titled Disposal on the Market desk (market-desk.tsx:1136), not as an hours countdown here; WD-02 adds that the Night inspection hardcodes the 0.5 (48 h) severity so the 24-72 h window is collapsed',
    );
    await expect(page.getByText(/dead-stock.*(hours|window)/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A notice to comply shows the countdown and a response action.', async ({
    page,
  }) => {
    await wasteBoard(page);
    test.fail(
      true,
      'gap: the notice card prints the issue date and admits "Days left and fine per day: not published for this notice" (manure-desk.tsx:991-997), though noticeToComplyDeadline and noticeFineCents exist (waste-system.ts:398-421: 14 days and 500¢/day)',
    );
    await expect(
      page.getByRole('region', { name: /notice to comply/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Missing a duty posts a specific penalty and a recovery step, never a silent failure.', async ({
    page,
  }) => {
    await wasteBoard(page);
    test.fail(
      true,
      'gap: penalty notices and journal fines exist, but no fine-per-day, no recovery action and no resolution column accompany a miss (manure-desk.tsx:1087-1143); WD-04 adds that the Night pass posts fines directly (cash can go negative) while automation uses payOrAccrue',
    );
    await expect(
      page.getByText(/Reschedule|recovery step/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The pollution rider can be quoted, activated and understood.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    // The uncovered state and the activation entry point are real.
    await expect(
      office.getByText(/No pollution rider - a spill penalty is carried in full\./),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Add pollution rider' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the rider is a cap input, not a decision - whole cents with no tiers, no coverage summary in words and no premium before commitment (manure.ts:862-924); WD-01 (High) adds that the cap is never consumed, so one 10% premium absorbs up to the full cap on every spill, every year',
    );
    await expect(
      office.getByText(/premium.*quote|quote.*premium/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The board is readable by keyboard and screen reader.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    await expect(office.getByText(/Clear: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the board is a stack of <details> rows without a captioned table or arrow-key row navigation (manure-desk.tsx:920-1080)',
    );
    await expect(office.getByRole('table', { name: /duty/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, duty code or contractor id appears on the board or in the sheets; duties are named in words.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    test.fail(
      true,
      'gap: notice codes print as badges on the board (manure-desk.tsx:990-995) and the MMP panel repeats the tool name get_mmp_status (manure-plan.ts:280-282)',
    );
    await noRawCodes(page);
    await noEngineIds(page);
    await office.getByRole('tab', { name: 'Compliance' }).click();
    await expect(office.getByText(/get_mmp_status/)).toHaveCount(0);
  });

  test('Dates and animal counts are bounded, unit-labelled and defaulted, and the rider premium is labelled a quote until activation.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    await office.getByRole('button', { name: 'Add pollution rider' }).click();
    const rider = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    // The cap is a bounded number input, but a bare cents one.
    await expect(rider.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: the collection date and dead-stock count have no bounded, unit-labelled, defaulted controls, and the rider cap is bare whole cents with no premium quote (manure.ts:864-871)',
    );
    await expect(rider.getByText(/premium.*quote|quote.*premium/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Each pickup, disposal, notice response and rider activation ends in an in-dialog receipt with its cost and next due date.', async ({
    page,
  }) => {
    const office = await wasteBoard(page);
    await office.getByRole('button', { name: 'Add pollution rider' }).click();
    const rider = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await rider.getByRole('button', { name: 'Review' }).click();
    await expect(
      rider.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic action receipt carries no duty-specific cost or next due date, and cost details print as raw strings (outcome-banner.tsx:596-607)',
    );
    await expect(rider.getByText(/next due date/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The board reflows to one card per duty at 360 px with no horizontal overflow, and the dead-stock countdown is announced politely.', async ({
    page,
  }) => {
    await wasteBoard(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no dead-stock countdown live region to announce, and duty rows are details elements rather than one card per duty',
    );
    await expect(page.getByText(/dead-stock.*\d+ ?h/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
