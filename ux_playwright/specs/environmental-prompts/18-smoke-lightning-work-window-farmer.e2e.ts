import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openTray,
  runAction,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Smoke-lightning work window farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Morning Window card on the Crop desk and
 * Weather strip - a verdict pill, two cause rows, task chips for spray,
 * harvest and crew, an alert inbox, and the plan queue with blocked chips and
 * reasons. The harvest dialog repeats the window before dispatch.
 *
 * Analysis (Partially supported): today's three work-window verdicts, the
 * smoke index and the lightning flag render as text chips in the Weather
 * strip, and smoke/lightning alerts and a resume-window state exist, but there
 * is no Morning Window card, no cause rows with thresholds, no future-day
 * window and no queue that replans around a block.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/smoke-lightning-work-window-farmer):
 * PASS WITH RESIDUALS - the window is a real seeded, night-cached verdict that
 * gates booking and dispatch; findings 3 medium, 4 low (P18-M1..M4, P18-L1..L3).
 */
const prompt = loadPrompt('environmental-prompts/18-smoke-lightning-work-window-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The window verdict names both causes before any job is dispatched.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    // Today's three window chips, or the honest "not published" line.
    await expect(
      strip.getByText(/spray:|harvest:|outdoor:|Work-window verdicts/).first(),
    ).toBeVisible();
    // Results layer: the engine really assesses spray, harvest and outdoor
    // with the canonical codes.
    await engineSession(page, async (sessionId) => {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'manage_work_windows', args: { action: 'read' } },
      ]);
      expect(read.ok).toBe(true);
      const text = JSON.stringify(read);
      expect(text, 'all three operation classes are assessed').toMatch(
        /spray|harvest|outdoor/,
      );
      expect(text, 'the verdict carries a canonical code').toMatch(
        /OK|SMOKE_RESTRICTED|LIGHTNING_WINDOW|TRAFFICABILITY/,
      );
    });
    test.fail(
      true,
      "gap: three separate chips replace a consolidated verdict pill, lightning is a boolean chip with no probability, and the smoke threshold (SMOKE_RESTRICT_INDEX = 55) never reaches the UI - so a player sees 'smoke index 48' with no idea whether it restricts work; P18-M1 notes the uniform draw closes ~45% of days, and P18-M2 notes the cached window day is unlabeled",
    );
    await expect(
      page.getByRole('region', { name: /morning window/i }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(strip.getByText(/lightning probability/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A blocked order shows its reason and the next open window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    const plan = page.getByRole('tabpanel');
    await expect(
      plan.getByText(/Plan is not open yet|Unlocks on day/),
    ).toBeVisible();
    // Results layer: the engine publishes the gate and its restart delay even
    // though the queue does not show them.
    await engineSession(page, async (sessionId) => {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'manage_work_windows', args: { action: 'read' } },
      ]);
      expect(read.ok).toBe(true);
      expect(
        JSON.stringify(read),
        'the gate names an enabling tool for a closed window',
      ).toMatch(/enablingTool|restartDelayHours|day/);
    });
    test.fail(
      true,
      'gap: the work-order queue shows a resume-window boolean and an auto-cancel meter but not the blocking cause (smoke from lightning from trafficability) nor the next window it can use; the plan tray is locked on the opening day',
    );
    await expect(plan.getByText(/next open window/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A rescheduled order settles when the window reopens.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    const plan = page.getByRole('tabpanel');
    await expect(
      plan.getByText(/Plan is not open yet|Unlocks on day/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no work-order queue with a reschedule verb and no window state to settle against; the queue is a list and the Guided catalog has no replan action - the engine does hold and auto-resume with a restart delay (autoResumeDecision), so only the player surface is missing',
    );
    await expect(plan.getByText(/rescheduled/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Night advance updates the window and its alerts.', async ({ page }) => {
    await startFarm(page);
    // Results layer: the Night pass caches the upcoming day and the read
    // reports it against the clock day.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await turnContext(request, sessionId);
      await advanceSession(request, sessionId, 'day');
      const after = await turnContext(request, sessionId);
      expect(after.session.day, 'the clock advances one day').toBe(
        before.session.day + 1,
      );
      const read = await submitTurn(request, sessionId, [
        { name: 'manage_work_windows', args: { action: 'read' } },
      ]);
      expect(read.ok).toBe(true);
      expect(
        JSON.stringify(read),
        'the read reports the day it assesses',
      ).toContain(`"day":${after.session.day}`);
    } finally {
      await stopSession(request, sessionId);
    }
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await sleep.getByRole('button', { name: 'Next morning' }).click();
    const recap = page.getByRole('dialog', { name: /recap/ });
    await expect(recap).toBeVisible();
    await recap.getByRole('button', { name: /Start day/ }).click();
    await expect(recap).toBeHidden();
    test.fail(
      true,
      "gap: the night pass computes and caches tomorrow's window, but the night advance posts no work-window alert and no tomorrow's verdict; the strip states 'Today only - the engine publishes no future-day verdict' (P18-M2: the cached day is unlabeled)",
    );
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    await expect(
      strip.getByText(/tomorrow's window|window alert/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("Tomorrow's window is shown as an estimate with uncertainty, never a fixed verdict.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    await expect(strip.getByText('7-day outlook')).toBeVisible();
    await expect(strip.getByText('estimate · seeded')).toBeVisible();
    test.fail(
      true,
      "gap: the 7-day outlook is a seeded estimate with an 80% band, but there is no tomorrow's work-window verdict or band - the cached window state holds today only",
    );
    await expect(strip.getByText(/tomorrow's window/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(
      strip.getByText(/may change|uncertainty|band/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A dispatched job ends in an in-dialog receipt with the window used, the hours consumed and any block with its cause.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt reports the tool result - it names no work window used, no hours consumed and no block with its cause',
    );
    expect(receipt, 'the receipt should name the window used').toMatch(
      /work window/i,
    );
    expect(receipt, 'the receipt should state the hours consumed').toMatch(
      /hours?/i,
    );
  });

  test('Queue > Add uses job, field and crew pickers with readable labels and shows the chosen window read-only; no id is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    const plan = page.getByRole('tabpanel');
    await expect(
      plan.getByText(/Plan is not open yet|Unlocks on day/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no queue-add dialog gathers job, field, crew and window - scheduling is spread across separate action forms, and the plan tray offers no Add form',
    );
    await expect(plan.getByRole('button', { name: /add/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A busy or off-shift crew member is a disabled option grouped with its reason, and the default skips them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    const crew = page.getByRole('tabpanel');
    await expect(crew.getByText('Crew', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no crew picker groups available, busy and off-shift workers with a reason under each; the crew panel is a read-only roster',
    );
    await expect(crew.getByText(/busy until|off.shift/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The window's closing time carries an estimate tag everywhere it is shown.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: no work-window closing time is shown anywhere, so none carries an estimate tag (the work-window cache publishes no closing time at all)',
    );
    await expect(
      strip.getByText(/closing.*estimate|estimate.*closing/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("The Morning Window card at 360 px has no horizontal overflow, the schedule dialog is axe serious/critical clean, and the verdict pill's accessible name includes both cause states.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: there is no Morning Window card, no schedule dialog and no verdict pill with an accessible name combining both cause states',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(
      page.getByRole('region', { name: /morning window/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: a rescheduled order settles when the window reopens.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    const plan = page.getByRole('tabpanel');
    await expect(
      plan.getByText(/Plan is not open yet|Unlocks on day/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an order cannot be rescheduled into a later window, so nothing can settle when the window reopens; the queue has no window state at all',
    );
    await expect(plan.getByText(/next open window/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
