import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  stopSession,
  submitTurn,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Four-phase-clock farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Day Clock card at the top of the farm
 * view - a four-segment phase strip, "Day 87 of 365", a season progress bar,
 * the tick readout in a detail popover, and the primary button ("Next phase" /
 * "Sleep..."). The Day Recap and Season Calendar sit one layer down.
 *
 * Analysis (Partially supported): the HUD names the day and phase, draws a
 * four-segment strip inside Run details, offers Next phase and a bounded sleep
 * dialog, and prints a boundary receipt; but the strip is not the clock, the
 * sleep preview lists no phase commits or deadlines, there is no tick readout
 * or day-close reconciliation, and the season calendar and two-run trace are
 * absent.
 *
 * Results (prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer):
 * Functional with boundary gaps; findings 0 critical, 0 high, 1 medium, 6 low -
 * the clock is real and wired (one `end_phase` runs exactly one `runTick`, four
 * fixed phases, tick/day/phase reconciled by the invariant gate, multi-day
 * sleep walks the normal cascade), but a sleep can step one day past the
 * attempt horizon (FB-01-01), phase hour windows are advisory (FB-01-02),
 * `wake_in_days=1` degrades to one phase (FB-01-03), observation `systems` is a
 * state-derived guess (FB-01-04), there is no crop-year progress readout
 * (FB-01-05), the night gate rejects documented `dry_run` previews (FB-01-06)
 * and the year-boundary snapshot is off by one (FB-01-07).
 */
const prompt = loadPrompt('extra-prompts/operations/01-four-phase-clock-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each phase boundary settles exactly once, and its receipt names what settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Day phases"]');
    await expect(strip.locator('[aria-current="step"]')).toHaveText(
      /morning/i,
    );
    await page.getByRole('button', { name: /Next phase/ }).click();
    await expect(strip.locator('[aria-current="step"]')).toHaveText(
      /afternoon/i,
    );
    await expect(page.locator('.fb-stamp').first()).toContainText(/afternoon/i);
    test.fail(
      true,
      'gap: no boundary receipt names the tick before/after or the items settled; boundaryReceiptLines only prints cash/alert/deadline deltas and the Night close, so a quiet phase shows nothing at all',
    );
    await expect(page.getByText(/tick \d+ → tick \d+/)).toBeVisible();
  });

  test('A multi-day sleep previews every intervening phase commit and performs them all.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await sleep.getByRole('radio', { name: /Never interrupt/ }).check();
    await sleep.getByRole('button', { name: 'Sleep 2 days' }).click();
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: /Day 3 begins/ }),
      'both simulated days landed',
    ).toBeVisible();
  });

  test('A multi-day sleep previews every intervening phase commit and performs them all. - previews', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    const confirm = sleep.getByRole('button', { name: /^Sleep \d+ day/ });
    await expect(confirm).toHaveText(/Sleep 2 days/);
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the sleep dialog never lists the intervening phase commits (it has no "Day 2 - afternoon - ..." rows) and the button does not count them',
    );
    await expect(confirm).toContainText(/phase commit/);
  });

  test('Two seed-1 runs show identical day-by-day traces, or the mismatch is flagged with day and tick.', async ({
    page,
  }) => {
    const first = await createSession(page.request, { seed: '1' });
    const second = await createSession(page.request, { seed: '1' });
    try {
      for (let step = 0; step < 3; step += 1) {
        await advanceSession(page.request, first.sessionId, 'phase');
        await advanceSession(page.request, second.sessionId, 'phase');
        const left = await turnContext(page.request, first.sessionId);
        const right = await turnContext(page.request, second.sessionId);
        expect(
          [left.session.day, left.session.phase],
          'the same seed reaches the same day and phase',
        ).toEqual([right.session.day, right.session.phase]);
        expect(left.finance?.cashCents).toBe(right.finance?.cashCents);
      }
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
    await startFarm(page);
    test.fail(
      true,
      'gap: the runs are deterministic through the API, but there is no trace comparison view in the season report to show the traces or flag a mismatch with day and tick',
    );
    await expect(page.getByRole('region', { name: /trace/i })).toBeVisible();
  });

  test('The clock never shows a tick or phase the engine has not published - unavailable fields say so.', async ({
    page,
  }) => {
    await startFarm(page);
    const sessionId = new URL(page.url()).searchParams.get('session');
    expect(sessionId, 'the farm URL carries its session').not.toBeNull();
    const response = await page.request.get(
      `/api/sessions/${encodeURIComponent(sessionId ?? '')}`,
    );
    expect(response.ok()).toBe(true);
    const body = (await response.json()) as {
      data: {
        context: {
          session: { day: number; phase: string; horizonDays: number };
        };
      };
    };
    const session = body.data.context.session;
    expect(['morning', 'afternoon', 'evening', 'night']).toContain(
      session.phase,
    );
    const stamp = page.locator('.fb-stamp').first();
    await expect(stamp).toContainText(new RegExp(session.phase, 'i'));
    await expect(stamp).toContainText(`Day ${session.day}`);
    await page.getByText('Run details').click();
    await expect(
      page.getByText(`horizon ${session.horizonDays}d`),
      'the horizon is the engine value, not a client constant',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the clock publishes no tick readout at all, so a tick can neither be shown nor marked unavailable - ContextBuiltAtView.tick is served and never rendered',
    );
    await expect(page.getByRole('button', { name: /Clock details/ })).toBeVisible();
  });

  test('The sleep day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(
      sleep.getByRole('button', { name: 'Sleep 1 day' }),
      'the default two-day sleep is clamped to the one day left',
    ).toBeVisible();
    await expect(sleep.getByText(/Pinned to the season end/)).toBeVisible();
    await expect(sleep.getByText(/only 1 day/)).toBeVisible();
    await expect(
      sleep.getByRole('button', { name: 'One day more' }),
    ).toBeDisabled();
    await expect(
      sleep.getByRole('button', { name: 'One day fewer' }),
    ).toBeDisabled();
  });

  test('The sleep day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason. - wake_in_days=1', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: { wake_in_days: 1, interrupt: 'none' } },
      ]);
      const after = await turnContext(page.request, sessionId);
      test.fail(
        true,
        'gap: FB-01-03 (Low) - the tool validates 1-30 and the envelope echoes sleep.days=1, but parseSleepRequest rejects <= 1, so only one phase (a quarter day) is simulated and an agent asking for a one-day sleep gets a quarter day',
      );
      expect(
        result.ok === false || after.session.day === before.session.day + 1,
        'wake_in_days=1 is either a whole day or refused',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The sleep day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason. - horizon overshoot', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, { days: 1 });
    try {
      const start = await turnContext(page.request, sessionId);
      const horizon = start.session.day + 1;
      const first = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: { wake_in_days: 2, interrupt: 'none' } },
      ]);
      expect(first.ok, 'the first sleep is accepted').toBe(true);
      const atHorizon = await turnContext(page.request, sessionId);
      expect(
        atHorizon.session.day,
        'the sleep is clamped to the days left',
      ).toBe(horizon);
      test.fail(
        true,
        'gap: FB-01-01 (Medium) - clampSleepToHorizon returns Math.max(1, remaining), so a sleep requested at the horizon still advances a full day past it, and simulatedDays is not upper-clamped before horizon-derived stewardship',
      );
      await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: { wake_in_days: 2, interrupt: 'none' } },
      ]);
      const after = await turnContext(page.request, sessionId);
      expect(
        after.session.day,
        'a sleep never crosses the attempt horizon',
      ).toBeLessThanOrEqual(horizon);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test("The sleep dialog's confirm button states the day count and the phase commits it will cross.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    const confirm = sleep.getByRole('button', { name: /^Sleep \d+ day/ });
    await expect(confirm).toHaveText(/Sleep 2 days/);
    test.fail(
      true,
      'gap: the confirm names only the day count; it never states the phase commits (four per day) it will cross',
    );
    await expect(confirm).toContainText(/phase commit/);
  });

  test('A completed sleep ends in a receipt that reconciles each day, and a mismatch stays visible instead of being corrected.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await sleep.getByRole('radio', { name: /Never interrupt/ }).check();
    await sleep.getByRole('button', { name: 'Sleep 2 days' }).click();
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the day recap carries no sleep receipt - no per-day reconciliation and no phase-commit count - so a mismatch could not stay visible either',
    );
    await expect(recap.getByText(/phase commits, all counted/)).toBeVisible();
  });

  test('At 360 px the phase strip and sleep dialog have no horizontal overflow and the primary button keeps a 44 px target.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Sleep button is 32 px tall (Button h-8), below the 44 px target',
    );
    const height = await sleep
      .getByRole('button', { name: /^Sleep \d+ day/ })
      .evaluate((button) =>
        Math.round(button.getBoundingClientRect().height),
      );
    expect(height).toBeGreaterThanOrEqual(44);
  });

  test("Axe reports no serious or critical violations with the sleep dialog open; segments' names match their visible labels.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await axeClean(page, { dialog: true });
    const segments = page.locator('[aria-label="Day phases"] > span.flex-1');
    await expect(segments).toHaveCount(4);
    await expect(segments.nth(0)).toHaveText(/morning/i);
    await expect(segments.nth(1)).toHaveText(/afternoon/i);
    await expect(segments.nth(2)).toHaveText(/evening/i);
    await expect(segments.nth(3)).toHaveText(/night/i);
    await expect(
      page.locator('[aria-label="Day phases"] [aria-current="step"]'),
    ).toHaveCount(1);
  });
});
