import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  closeAction,
  openSession,
  previewCalls,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  noOverflow360,
  previewThenConfirm,
} from '../../../support/probes.ts';

/**
 * Fidelity-level farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the fidelity badge in the desk header, the
 * "what this lens changes" popover, the noisy-value styling, the delayed-feed
 * date line, the missing-slice notice, and the day-recap fidelity note. A
 * compare drawer that shows the same card under Full beside the current lens.
 *
 * Analysis (Partially supported): the four fidelity levels exist as a
 * deterministic, read-only projection and the AI cockpit can select them, with
 * a badge and a warning line in the Guided Farm, but nothing marks which values
 * are perturbed, nothing shows a delayed feed's date, a missing slice is never
 * named, and there is no compare drawer, raw-values toggle or settlement
 * receipt comparison.
 *
 * Results (prompt_results/agent-extra-readiness/observability/fidelity-level-farmer):
 * PARTIAL - structurally view-only, but delayed and missing are not faithful;
 * findings 0 high, 4 medium, 3 low, 2 info - both transforms are pure functions
 * that never receive farm state and `full` is identity, but the missing
 * projection leaves sibling totals and cursors stale (FL-01), noisy magnitudes
 * are relative for additive-intent keys (FL-02), delayed leaks future dates and
 * over-deletes nested records (FL-03) and clears all postings while leaving
 * `noticeCount` stale (FL-04).
 */
const prompt = loadPrompt('extra-prompts/observability/10-fidelity-level-farmer.md');

/** Create one session under a named lens through the same API the setup uses. */
async function createLensSession(
  page: Page,
  lens: 'full' | 'noisy' | 'delayed' | 'missing',
  seed = 'ux-fidelity',
): Promise<string> {
  const response = await page.request.post('/api/sessions', {
    data: {
      mode: 'manual',
      participant: 'ux-playwright',
      seed,
      observability: lens,
    },
  });
  expect(response.ok(), `the ${lens} lens is accepted`).toBe(true);
  const body = (await response.json()) as {
    data: { session: { sessionId: string } };
  };
  return body.data.session.sessionId;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The fidelity badge names the current lens on every affected surface.', async ({
    page,
  }) => {
    const full = await createLensSession(page, 'full');
    try {
      await openSession(page, full);
      await page.getByText('Run details').click();
      await expect(page.getByText('fidelity: full').first()).toBeVisible();
      await expect(
        page.getByText(/Under full fidelity/),
        'a full view carries no warning line',
      ).toHaveCount(0);
      test.fail(
        true,
        'gap: the lens is only a small badge inside the Run details disclosure of the HUD; the desk header, cards and day recap carry no fidelity label, and the badge reads "fidelity: full" rather than "View fidelity: Full"',
      );
      await expect(page.getByText('View fidelity: Full')).toBeVisible();
    } finally {
      await stopSession(page.request, full);
    }
  });

  test('The Full view matches the raw observation exactly.', async ({
    page,
  }) => {
    const full = await createLensSession(page, 'full');
    try {
      await openSession(page, full);
      await page.getByText('Run details').click();
      await expect(page.getByText('fidelity: full').first()).toBeVisible();
      test.fail(
        true,
        'gap: no raw-values toggle or compare drawer exists, so the unperturbed observation is never shown beside the view (results FL-09: the full level carries no observability metadata or report key)',
      );
      await expect(
        page.getByRole('button', { name: /show raw values/i }),
      ).toBeVisible();
    } finally {
      await stopSession(page.request, full);
    }
  });

  test('Noisy values never change state, ids or counts.', async ({ page }) => {
    const full = await createLensSession(page, 'full');
    const noisy = await createLensSession(page, 'noisy');
    try {
      const exact = await sessionDetail(page.request, full);
      const wobbling = await sessionDetail(page.request, noisy);
      expect(
        wobbling.context?.records?.map((record) => `${record.kind}:${record.id}`),
        'record ids and counts are identical under noise',
      ).toEqual(
        exact.context?.records?.map((record) => `${record.kind}:${record.id}`),
      );
      expect(
        wobbling.context?.tools?.map((tool) => tool.name),
        'the tool list is not perturbed',
      ).toEqual(exact.context?.tools?.map((tool) => tool.name));
      expect(
        wobbling.context?.finance?.cashCents,
        'cash is state, not a noisy reading',
      ).toBe(exact.context?.finance?.cashCents);
      await openSession(page, noisy);
      await expect(page.getByText(/Under noisy fidelity/)).toBeVisible();
      test.fail(
        true,
        'gap: the perturbation is engine-side only - no value on screen carries the "±" estimate marker or a dotted underline, so a perturbed number looks identical to a settled one (results FL-02: read magnitudes are relative for additive-intent keys such as healthPct and soilTemperatureC; FL-07: noisy values are unclamped)',
      );
      await expect(page.locator('[data-estimate], .estimate-marker').first()).toBeVisible();
    } finally {
      await stopSession(page.request, full);
      await stopSession(page.request, noisy);
    }
  });

  test('A delayed view never shows a record dated after the current day.', async ({
    page,
  }) => {
    const delayed = await createLensSession(page, 'delayed');
    try {
      const detail = await sessionDetail(page.request, delayed);
      const currentDay = detail.context?.session.day ?? 0;
      const notices =
        (detail.context as unknown as {
          notices?: readonly { day: number }[];
        })?.notices ?? [];
      for (const notice of notices) {
        expect(
          notice.day,
          'a delayed notice is never dated after the current day',
        ).toBeLessThanOrEqual(currentDay);
      }
      await openSession(page, delayed);
      await expect(page.getByText(/Under delayed fidelity/)).toBeVisible();
      test.fail(
        true,
        'gap: the UI shows no per-row date and no "showing up to day N" header, so the player cannot tell a delayed empty list from an actually empty one (results FL-03: future-dated records leak and nested current-day children delete whole parents; FL-04: all postings/events are cleared and noticeCount is left stale)',
      );
      await expect(
        page.getByText(/showing up to day \d+/i),
      ).toBeVisible();
    } finally {
      await stopSession(page.request, delayed);
    }
  });

  test('A missing view never desyncs totals, counts or derived fields.', async ({
    page,
  }) => {
    const full = await createLensSession(page, 'full');
    const missing = await createLensSession(page, 'missing');
    try {
      const exact = await sessionDetail(page.request, full);
      const sparse = await sessionDetail(page.request, missing);
      expect(
        sparse.context?.finance,
        'the finance totals are not desynced by a missing slice',
      ).toEqual(exact.context?.finance);
      expect(sparse.context?.session.day).toBe(exact.context?.session.day);
      expect(sparse.context?.session.phase).toBe(exact.context?.session.phase);
      await openSession(page, missing);
      await expect(page.getByText(/Under missing fidelity/)).toBeVisible();
      test.fail(
        true,
        'gap: a hidden slice simply disappears - no card says "hidden in this view", and the omission count the engine computes is never shown (results FL-01: the missing read projection keeps sibling totals, cursors and derived counts; FL-05: capacity and cross-references stay stale)',
      );
      await expect(page.getByText(/hidden in this view/i)).toBeVisible();
    } finally {
      await stopSession(page.request, full);
      await stopSession(page.request, missing);
    }
  });

  test('An action under any lens settles against the same underlying state as Full.', async ({
    page,
  }) => {
    const sessions = {
      full: await createLensSession(page, 'full'),
      noisy: await createLensSession(page, 'noisy'),
      delayed: await createLensSession(page, 'delayed'),
      missing: await createLensSession(page, 'missing'),
    };
    try {
      const settled: Record<string, string | undefined> = {};
      for (const [lens, sessionId] of Object.entries(sessions)) {
        const result = await submitTurn(page.request, sessionId, [
          { name: 'end_phase', args: {} },
        ]);
        expect(result.ok, `the ${lens} lens accepts the same call`).toBe(true);
        settled[lens] = (
          result.results[0] as unknown as { stateHash?: string } | undefined
        )?.stateHash;
      }
      expect(settled['full'], 'the engine publishes a settled state hash').toBeDefined();
      for (const lens of ['noisy', 'delayed', 'missing']) {
        expect(
          settled[lens],
          `the settled state hash is identical under ${lens}`,
        ).toBe(settled['full']);
      }
    } finally {
      for (const sessionId of Object.values(sessions)) {
        await stopSession(page.request, sessionId);
      }
    }
  });

  test('The compare drawer shows the same card under the current lens and Full.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare drawer and no per-card compare action, so the current lens and Full cannot be shown side by side',
    );
    await expect(page.getByRole('dialog', { name: /compare/i })).toBeVisible();
  });

  test('The lens is chosen from the published radio set, and every affected surface names the current lens.', async ({
    page,
  }) => {
    const noisy = await createLensSession(page, 'noisy');
    try {
      const detail = await sessionDetail(page.request, noisy);
      expect(
        (detail as unknown as { session?: { observability?: string } }).session
          ?.observability,
        'the API publishes the noisy lens on the session',
      ).toBe('noisy');
      await openSession(page, noisy);
      await expect(page.getByText(/Under noisy fidelity/)).toBeVisible();
      test.fail(
        true,
        "gap: the lens can only be set through the API's observability field; the start-farm screen renders no Full / Noisy / Delayed / Missing radio set, and the AI launch form offers bare words with no explanation",
      );
      await expect(
        page.getByRole('radiogroup', { name: /fidelity|view clarity/i }),
      ).toBeVisible();
    } finally {
      await stopSession(page.request, noisy);
    }
  });

  test("The preview's cost line is labelled as coming from the true state and is identical under every lens. - identical under every lens", async ({
    page,
  }) => {
    const full = await createLensSession(page, 'full');
    const noisy = await createLensSession(page, 'noisy');
    try {
      const exact = await previewCalls(page.request, full, [
        { name: 'end_phase', args: {} },
      ]);
      const wobbling = await previewCalls(page.request, noisy, [
        { name: 'end_phase', args: {} },
      ]);
      expect(exact.length, 'the preview answers').toBeGreaterThan(0);
      expect(
        wobbling.map((entry) => ({
          digest: entry.previewDigest,
          before: entry.stateHashBefore,
          changed: entry.changedSections,
        })),
        'the preview is computed from the true state, never the lens',
      ).toEqual(
        exact.map((entry) => ({
          digest: entry.previewDigest,
          before: entry.stateHashBefore,
          changed: entry.changedSections,
        })),
      );
    } finally {
      await stopSession(page.request, full);
      await stopSession(page.request, noisy);
    }
  });

  test("The preview's cost line is labelled as coming from the true state and is identical under every lens. - cost line labelled", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /Move the clock/ }).click();
    await page
      .locator('button[data-game-action="advance-phase"]')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByRole('button', { name: 'Do it' })).toBeVisible();
    test.fail(
      true,
      'gap: the preview cost line is not labelled with its true-state basis; the dialog only says what would change',
    );
    await expect(page.getByText(/same under every lens/)).toBeVisible();
  });

  test('Each action under a lens ends in a receipt, and the compare drawer can show the Full receipt beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /Move the clock/ }).click();
    await previewThenConfirm(page, { actionId: 'advance-phase' });
    await closeAction(page);
    test.fail(
      true,
      'gap: the action receipt exists, but no compare drawer can show the Full receipt beside it',
    );
    await expect(page.getByRole('dialog', { name: /compare/i })).toBeVisible();
  });

  test('At 360 px the popover and the stacked compare drawer have no horizontal overflow and controls keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no fidelity popover or compare drawer, and the HUD controls are 28-32 px tall, below the 44 px target',
    );
    const short = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test("Axe reports no serious or critical violations with the compare drawer open; the badge's name matches its visible label.", async ({
    page,
  }) => {
    const full = await createLensSession(page, 'full');
    try {
      await openSession(page, full);
      await page.getByText('Run details').click();
      await expect(page.getByText('fidelity: full').first()).toBeVisible();
      test.fail(
        true,
        'gap: the badge\'s visible label is "fidelity: full" and no "View fidelity: Full" accessible name exists; there is no compare drawer to open for axe',
      );
      await expect(page.getByText('View fidelity: Full')).toBeVisible();
    } finally {
      await stopSession(page.request, full);
    }
  });
});
