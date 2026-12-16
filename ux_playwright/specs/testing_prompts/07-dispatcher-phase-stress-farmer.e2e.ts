import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advancePhase,
  advanceSession,
  createSession,
  openOffice,
  openTray,
  previewCalls,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  idempotencyConflict,
  keyboardShortcuts,
  noOverflow360,
  plainLanguage,
  phaseLockRefusal,
} from '../../support/probes.ts';

/**
 * Dispatcher / phase-budget stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm summary's day strip (phase, rounds
 * left), the Journal's call log, the Work orders queue, and the Day recap. The
 * phase lock banner appears wherever a Night action is attempted.
 *
 * Analysis (Partially supported): the round budget, the current phase and a
 * Night refusal are visible, and the dispatcher already reports failure locks
 * with their clearing phase, clamps a multi-day sleep to the horizon and
 * dedupes call ids; but the Guided Farm has no always-visible day strip, no
 * lock banner listing what still works, no low-budget warning that names
 * blocked work, no surviving batch ticket, no call log and no idempotency
 * surface, so a busy day is honest only after the fact in the journal.
 *
 * Results (prompt_results/testing-readiness/dispatcher-phase-stress-farmer):
 * largely functional with configuration and contract gaps; findings 0 high,
 * 2 medium, 6 low, 2 info - DSF-01 observability percentages unconsumed and
 * DSF-02 strike-key alias bypass (medium); DSF-03 batch result truncation,
 * DSF-04 phase-scoped idempotency, DSF-05 stale delayed counts, DSF-06 guard
 * precedence, DSF-08 replay until-day and DSF-10 rolled-back code relabel
 * (low); DSF-07 locale sort and DSF-09 dry-run context share (info).
 */
const prompt = loadPrompt('testing_prompts/07-dispatcher-phase-stress-farmer.md');

/** Advance an API session until the Night phase, asserting it arrived. */
async function reachNight(
  request: Parameters<typeof advanceSession>[0],
  sessionId: string,
): Promise<void> {
  for (let step = 0; step < 4; step += 1) {
    const context = await turnContext(request, sessionId);
    if (context.session.phase === 'night') break;
    await advanceSession(request, sessionId, 'phase');
  }
  const context = await turnContext(request, sessionId);
  expect(context.session.phase, 'the clock reached Night').toBe('night');
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The rounds remaining and any lock's clearing phase are always visible in the phase they apply.", async ({
    page,
  }) => {
    await startFarm(page);
    // The HUD meter is numeric and names the budget in its accessible name.
    const meter = page.getByRole('img', {
      name: /actions left this phase/,
    });
    await expect(meter).toBeVisible();
    await expect(meter).toContainText(/\d+\/\d+/);
    await expect(
      page.getByText(/morning|midday|evening|night/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the four-chip PhaseStrip lives inside the "Run details" disclosure (farm-summary.tsx:338), so during play the player sees one phase stamp, not Morning/Midday/Evening/Night with the current one lit; no lock icon with its clearing phase sits on the HUD',
    );
    for (const phase of ['Morning', 'Midday', 'Evening', 'Night']) {
      await expect(
        page.getByRole('button', { name: phase, exact: true }),
      ).toBeVisible();
    }
  });

  test('A Night mutation is refused with the phase reason, and what still works is listed.', async ({
    page,
  }) => {
    await startFarm(page);
    await phaseLockRefusal(page);
    // Engine authority: at Night a mutation is refused, while a read and a
    // preview still answer.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      await reachNight(page.request, sessionId);
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: {} },
      ]);
      expect(refused.ok, 'a Night mutation is refused').toBe(false);
      expect(refused.code).toBe('PHASE_NOT_ALLOWED');
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_farm_summary', args: {} },
      ]);
      expect(read.ok, `the read still works at Night: ${read.code}`).toBe(
        true,
      );
      const previews = await previewCalls(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
      ]);
      expect(previews.length, 'the preview still answers at Night').toBeGreaterThan(
        0,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no lock banner lists what still works - the only Night explanation arrives inside a refused outcome (outcome-banner.tsx:517-519), and the still-allowed tool list is not in the PHASE_NOT_ALLOWED details',
    );
    await expect(
      page.getByText(
        'Night settles the day. Changes reopen in Morning. Reads, previews and advancing still work.',
      ),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Advance to morning/i }),
    ).toBeVisible();
  });

  test('A reused call id with different arguments is a conflict, never a stale replay or a double post.', async ({
    page,
  }) => {
    await startFarm(page);
    // Same phase: a reused id with changed arguments is refused.
    await idempotencyConflict(page);
    // Across a phase boundary the id no longer dedupes (DSF-04): the same
    // call id with the same arguments executes twice and moves cash twice.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const call = {
        name: 'buy_livestock',
        args: { species: 'feedlot', head: 1 },
        callId: 'ux-cross-phase',
      } as const;
      const first = await submitTurn(page.request, sessionId, [call]);
      expect(first.ok, `the first call succeeds: ${first.code}`).toBe(true);
      await advanceSession(page.request, sessionId, 'phase');
      const cashBeforeReplay =
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      const replay = await submitTurn(page.request, sessionId, [call]);
      const cashAfterReplay =
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      test.fail(
        true,
        'gap: DSF-04 (Low) - the idempotency digest includes phase/day/year and the cache is cleared on every phase advance (dispatcher.ts:900-919, :806, :1428, :1577, :1603), so a reused callId with identical args on the next phase executes again and posts the cash a second time',
      );
      expect(replay.ok, 'a reused call id never double-posts').toBe(false);
      expect(
        cashAfterReplay,
        'the reused call id moves no cash',
      ).toBe(cashBeforeReplay);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A failed batch leaves no applied row and its ticket shows each row.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const batch = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(batch.ok, 'a batch with one bad call is not ok').toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the failed batch leaves no applied row',
      ).toBe(cashBefore);
      expect(
        batch.results.some((entry) => entry.rolledBack === true),
        'the receipt says the earlier call was rolled back',
      ).toBe(true);
      test.fail(
        true,
        'gap: DSF-03 (Low) and DSF-10 (Low) - invokeBatch breaks on the first failure so the ticket has fewer envelopes than calls (the unexecuted row is silently absent), and the rolled-back successful call is relabelled VALIDATION_ERROR instead of keeping its own code',
      );
      expect(
        batch.results.length,
        'the ticket has one row per submitted call',
      ).toBe(2);
      expect(
        batch.results[0]?.code,
        'the rolled-back row keeps its own outcome code',
      ).not.toBe('VALIDATION_ERROR');
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A sleep request is clamped with the limit shown and the stop day reported.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    // Before confirm: the stepper never promises past the season end.
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    await expect(sleep.getByText(/Pinned to the season end/)).toBeVisible();
    // Engine authority: the dispatcher reports the requested, clamped and
    // simulated days even when the request is far past the horizon.
    const { sessionId } = await createSession(page.request, {
      seed: '1',
      days: 2,
    });
    try {
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 12, interrupt: 'critical' },
        },
      ]);
      expect(result.ok, `the sleep call succeeds: ${result.code}`).toBe(true);
      const sleepDetails = result.results[0]?.details?.['sleep'] as
        | {
            requestedDays?: number;
            clampedToDays?: number;
            simulatedDays?: number;
          }
        | undefined;
      expect(sleepDetails?.requestedDays).toBe(12);
      expect(
        sleepDetails?.clampedToDays,
        'the clamp is reported against the 2-day horizon',
      ).toBeDefined();
      expect(sleepDetails?.simulatedDays).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    await sleep.getByRole('button', { name: /^Sleep \d+ day/ }).click();
    await expect(page.getByText(/Slept up to \d+ day/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the receipt loses the clamp - the toast reads "Slept up to N days" (GameScreen.tsx:716) and never reports requestedDays, clampedToDays or simulatedDays (dispatcher.ts:1663-1676)',
    );
    await expect(page.getByText(/Asked for \d+ days?; stopped at/)).toBeVisible();
    await expect(page.getByText(/Woke on day \d+/)).toBeVisible();
  });

  test('Every phase commits a snapshot and transcript even under heavy call volume.', async ({
    page,
  }) => {
    await startFarm(page);
    await advancePhase(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The history desk publishes the commit chain and its save cursor.
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    await expect(
      office.getByText(/[1-9]\d* committed snapshot/),
    ).toBeVisible();
    await expect(
      office.getByText(/Save cursor: snapshot .* transcript/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: phase commits are engine-side and only visible in the History desk - there is no in-game per-phase commit status, and no surface reports a phase closed by budget as committed',
    );
    await expect(page.getByText(/phase committed/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or bare call id appears in the call log or batch composer; each row reads in farm words with its arguments named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no call log - the journal keeps the last receipt plus ten grouped turn entries (journal-panel.tsx:185-191), with no per-call row of plain-word action, status chip, code, round cost and receipt link, and the batch composer has no named-argument rows',
    );
    await expect(
      page.getByRole('region', { name: /call log/i }),
    ).toBeVisible();
    await expect(page.getByText(/applied|queued|partial|refused/).first()).toBeVisible();
  });

  test('The rounds meter is a number, the sleep bound is stated before confirm, and an unpublished budget reads "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page, { days: 3 });
    const meter = page.getByRole('img', {
      name: /actions left this phase/,
    });
    await expect(meter).toBeVisible();
    await expect(meter).toContainText(/\d+\/\d+/);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: an absent round budget renders no meter at all (the pips are omitted when roundsLeft is undefined) rather than the word "unavailable", so the player cannot tell an unknown budget from a full one',
    );
    await expect(page.getByText(/Rounds unavailable/i)).toBeVisible();
  });

  test('The round cost and post-call rounds are visible before the send, and the receipt shows the rounds spent with the outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByText(/Uses 1 round · \d+ left/)).toBeVisible();
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    await action.getByRole('button', { name: 'Review' }).click();
    const confirm = action.getByRole('button', { name: /^(Do it|Run check)$/ });
    if (await confirm.isVisible()) {
      await confirm.click();
      await expect(action.getByText(/That is (done|the answer)/)).toBeVisible();
      test.fail(
        true,
        'gap: the receipt states the outcome but not the rounds spent - there is no "1 round spent" line reconciling the meter against the log',
      );
      await expect(action.getByText(/rounds? spent/i)).toBeVisible();
    }
  });

  test('A rejected row keeps its place in the log with its code and plain sentence, and an interaction test drives Night refusal -> advance -> completion.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      await reachNight(page.request, sessionId);
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: {} },
      ]);
      expect(refused.ok, 'the Night call is refused').toBe(false);
      expect(refused.code).toBe('PHASE_NOT_ALLOWED');
      // The refusal keeps its place in the inbox with its code and a plain
      // sentence, not just a toast.
      const detail = await sessionDetail(page.request, sessionId);
      const inbox = (detail.inbox ?? []) as readonly {
        code?: string;
        ok?: boolean;
        text?: string;
      }[];
      expect(
        inbox.some(
          (entry) =>
            entry.code === 'PHASE_NOT_ALLOWED' &&
            entry.ok === false &&
            /refused/i.test(entry.text ?? ''),
        ),
        'the rejected row is kept in the log with its code and plain sentence',
      ).toBe(true);
      // Advance to Morning and finish real work.
      await advanceSession(page.request, sessionId, 'phase');
      const morning = await turnContext(page.request, sessionId);
      expect(morning.session.phase).toBe('morning');
      const done = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
      ]);
      expect(done.ok, `the work completes in Morning: ${done.code}`).toBe(
        true,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Guided Farm has no call log, so the rejected row is not kept as a row the player can inspect with its code and plain sentence, and no interaction test exists in the product for Night refusal -> advance -> completion',
    );
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /call log/i }),
    ).toBeVisible();
  });

  test('The day strip and batch dialog are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await keyboardShortcuts(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: the phase chips are spans inside Run details rather than keyboard buttons, there is no batch dialog with reorder controls, and the Plan tray carries no all-or-nothing warning or predicted-outcome chips',
    );
    await openTray(page, 'Plan');
    await expect(page.getByText(/all-or-nothing/i)).toBeVisible();
    await expect(
      page.getByRole('button', { name: /reorder/i }).first(),
    ).toBeVisible();
    await axeClean(page);
  });
});
