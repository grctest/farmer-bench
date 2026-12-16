import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openTray,
  stopSession,
  submitTurn,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Phase-wake farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Sleep dialog, the interrupt setting, the
 * wake card, the morning briefing with its quiet-day hint, and the day-recap
 * line for interrupted sleeps. A "slept through" summary when a multi-day
 * sleep completes without interruption.
 *
 * Analysis (Partially supported): multi-day sleep with a critical interrupt
 * exists end to end and the engine stops early with a recorded reason, but the
 * dashboard never previews what could wake the player, never shows a wake card
 * or the quiet-day hint, and throws away the sleep outcome it receives.
 *
 * Results (prompt_results/agent-extra-readiness/observability/phase-wake-farmer):
 * PASS WITH FINDINGS; findings 3 medium, 2 low - the wake path is live and
 * correctly wired (the tool previews wake triggers, `advanceSleepDays` consults
 * the same helpers at the start and each morning, `interrupt: 'none'` never
 * wakes, single-phase advances never consult the list, bankruptcy wakes), but
 * only zone/pen/withdrawal alerts can wake (P-01), `quietDayHint` only looks at
 * zone alerts and near deadlines (P-02), the withdrawal wake fires on expired
 * treatment records (P-03) and wake is only evaluated at day boundaries (P-04).
 */
const prompt = loadPrompt('extra-prompts/observability/07-phase-wake-farmer.md');

/** Open the Sleep dialog from the HUD's Rest control. */
async function sleepDialog(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await expect(sleep).toBeVisible();
  return sleep;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A critical zone, pen or withdrawal alert shortens a seeded multi-day sleep when the interrupt is `critical`.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await expect(
      sleep.getByRole('radio', { name: /On critical alerts/ }),
      'the interrupt defaults to critical',
    ).toBeChecked();
    test.fail(
      true,
      'gap: no seeded critical zone, pen or withdrawal event is reachable from Guided Farm, and there is no wake card to show an early wake; the interrupt preview exists only inside the tool result (results P-01: the wake filter accepts only zone/pen/withdrawal alerts, so a critical cash-flow, disease or incident alert never shortens a sleep)',
    );
    await expect(page.getByText(/Woke for:/)).toBeVisible();
  });

  test('A critical zone, pen or withdrawal alert shortens a seeded multi-day sleep when the interrupt is `critical`. - interrupt can only shorten', async ({
    page,
  }) => {
    const critical = await createSession(page.request, {
      seed: 'ux-phase-wake',
    });
    const none = await createSession(page.request, { seed: 'ux-phase-wake' });
    try {
      const start = await turnContext(page.request, critical.sessionId);
      const criticalSleep = await submitTurn(page.request, critical.sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 3, interrupt: 'critical' },
        },
      ]);
      const noneSleep = await submitTurn(page.request, none.sessionId, [
        { name: 'end_phase', args: { wake_in_days: 3, interrupt: 'none' } },
      ]);
      expect(criticalSleep.ok, 'the critical sleep is accepted').toBe(true);
      expect(noneSleep.ok, 'the uninterruptible sleep is accepted').toBe(true);
      const afterCritical = await turnContext(page.request, critical.sessionId);
      const afterNone = await turnContext(page.request, none.sessionId);
      expect(
        afterNone.session.day,
        'interrupt none always simulates every requested day',
      ).toBe(start.session.day + 3);
      expect(
        afterCritical.session.day,
        'critical interrupts can only wake earlier, never sleep longer',
      ).toBeLessThanOrEqual(afterNone.session.day);
    } finally {
      await stopSession(page.request, critical.sessionId);
      await stopSession(page.request, none.sessionId);
    }
  });

  test('Interrupt mode `none` never wakes early, and single-phase sleeps are unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await expect(
      sleep.getByRole('radio', { name: /On critical alerts/ }),
    ).toBeChecked();
    await expect(
      sleep.getByRole('radio', { name: /Never interrupt - sleep the full span/ }),
    ).not.toBeChecked();
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-phase-wake-none',
    });
    try {
      const start = await turnContext(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 2, interrupt: 'none' },
        },
      ]);
      expect(result.ok).toBe(true);
      const after = await turnContext(page.request, sessionId);
      expect(
        after.session.day,
        'interrupt none simulates both requested days',
      ).toBe(start.session.day + 2);
      const phaseBefore = after.session.phase;
      const single = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {} },
      ]);
      expect(single.ok).toBe(true);
      const one = await turnContext(page.request, sessionId);
      expect(
        one.session.day,
        'a single-phase sleep crosses exactly one boundary',
      ).toBe(after.session.day + (phaseBefore === 'night' ? 1 : 0));
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await sleep.getByRole('button', { name: 'Next morning' }).click();
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the engine computes quiet_day_hint (and suppresses it for warnings and near deadlines), but no Guided Farm surface renders it, so neither the hint nor its suppression can be observed (results P-02: the hint only checks zone alerts, so it can claim quiet over a critical cash-flow, herd-health, disease or incident alert)',
    );
    await expect(page.getByText(/Quiet day:/)).toBeVisible();
  });

  test('The wake card names the alert, its source and the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await sleepDialog(page);
    test.fail(
      true,
      'gap: there is no wake card - an early wake only closes the sleep dialog, and the alert id, source and enabling action are never shown together (results P-03: a withdrawal wake can fire on an expired treatment record, so the card would name an alarm that no longer exists)',
    );
    await expect(page.getByRole('region', { name: /wake/i })).toBeVisible();
    await expect(page.getByText(/sleep remaining: \d+ days?/i)).toBeVisible();
  });

  test('Handling the waking alert and returning to sleep continues the remaining days.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await sleep.getByRole('button', { name: 'Next morning' }).click();
    await expect(
      page.getByRole('dialog', { name: /Day \d+ recap/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: without a wake card there is no "return to sleep" with the remaining days; the sleep dialog starts over at its default count',
    );
    await expect(
      page.getByRole('button', { name: /Return to sleep/ }),
    ).toBeVisible();
  });

  test('An interrupted sleep is recorded in the journal with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await sleep.getByRole('radio', { name: /Never interrupt/ }).check();
    await sleep.getByRole('button', { name: 'Sleep 2 days' }).click();
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await recap.getByRole('button', { name: /Start day/ }).click();
    await openTray(page, 'Journal');
    await expect(page.getByText(/Slept up to 2 days/)).toBeVisible();
    test.fail(
      true,
      'gap: the journal keeps only the submitted title "Slept up to N days" and the tool code line; the wake reason, the days actually slept (simulatedDays) and the alert that cut it short are not recorded',
    );
    await expect(page.getByText(/Woke on day|wake reason/i)).toBeVisible();
  });

  test('The sleep day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    const sleep = await sleepDialog(page);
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
    // Results (stage 1): the engine itself bounds the multi-day sleep to
    // wake_in_days 1-30, so a 31-day request is refused before any clock move.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 31, interrupt: 'critical' },
        },
      ]);
      expect(
        refused.ok,
        'a day count past the engine bound is refused',
      ).toBe(false);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day, 'a refused sleep moves no day').toBe(
        before.session.day,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The confirm button states the day count, the phase commits and what could wake the player.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    const confirm = sleep.getByRole('button', { name: /^Sleep \d+ day/ });
    await expect(confirm).toHaveText(/Sleep 2 days/);
    await expect(
      sleep.getByText(/wake on day \d+/),
      'the landing day is named beside the stepper',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the confirm names only the day count; the dialog never counts the phase commits (four per day) it will cross and never previews what could wake the player',
    );
    await expect(confirm).toContainText(/phase commit/);
    await expect(confirm).toContainText(/wake you/);
  });

  test('The morning briefing opens with a receipt that reconciles the days slept, and a wake names the alert and source that cut it short.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await sleep.getByRole('button', { name: 'Next morning' }).click();
    await expect(
      page.getByRole('dialog', { name: /Day \d+ recap/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the morning recap opens, but it carries no sleep receipt - it shows only the farm delta lines, so the days slept are never reconciled and a wake reason is never named',
    );
    await expect(page.getByText(/Slept 1 day: day \d+ to \d+/)).toBeVisible();
  });

  test('At 360 px the sleep dialog and wake card have no horizontal overflow and controls keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const sleep = await sleepDialog(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the stepper, radios and Sleep button are 28-32 px tall (Button h-7/h-8), below the 44 px target, and no wake card exists',
    );
    const short = await sleep.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every control is at least 44 px').toEqual([]);
  });

  test('Axe is clean with the sleep dialog open, and no raw alert id, phase code or JSON appears outside a technical-details disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await sleepDialog(page);
    await axeClean(page, { dialog: true });
    await plainLanguage(page);
  });
});
