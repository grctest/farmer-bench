import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  test,
} from '../../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openSession,
  openTray,
  previewCalls,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Night-mutation-gate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Night desk replaces the action tray when
 * Night begins - a calm banner, read-only farm and work-order cards, a "Preview
 * tomorrow" button, and the primary "Wake to morning" action. Mutating verbs on
 * the Work Orders board carry a lock chip.
 *
 * Analysis (Partially supported): the engine enforces a real Night gate and the
 * dashboard shows a Night banner with locked-verb chips, a Wake to morning
 * action and a plain phase-lock refusal; but there is no Night desk of
 * read-only cards, previews are unreachable from Guided Farm's locked verbs, a
 * blocked verb cannot be opened for its explanation, the batch preview does not
 * check the gate, and the morning receipt does not group settled crew work.
 *
 * Results (prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer):
 * the gate is live and sound, dry-run survival is not; findings 0 critical,
 * 0 high, 1 medium, 4 low - the gate is applied in `invokeToolCore` for every
 * call path, reads survive, `end_phase` exits Night and no alias or batch bypass
 * was found, but a `dry_run` preview of a mutating tool is refused with
 * `PHASE_NOT_ALLOWED` (FB-02-01), the Night tool list advertises mutations the
 * gate rejects (FB-02-02), Night guidance is only rendered in the Evening prompt
 * (FB-02-03), alias-only names are unreachable (FB-02-04) and a standard year
 * never exercises the gate (FB-02-05).
 */
const prompt = loadPrompt('extra-prompts/operations/02-night-mutation-gate-farmer.md');

/** Create a farm, fast-forward it to Night through the API and open it. */
async function nightFarm(page: Page): Promise<string> {
  const { sessionId } = await createSession(page.request, { seed: 'ux-night' });
  for (let step = 0; step < 4; step += 1) {
    const context = await turnContext(page.request, sessionId);
    if (context.session.phase === 'night') break;
    await advanceSession(page.request, sessionId, 'phase');
  }
  await openSession(page, sessionId);
  return sessionId;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A mutating action at Night is refused with a plain reason that names the blocking phase.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await expect(
        page.getByText('Night - the farm is settling.'),
      ).toBeVisible();
      await expect(page.getByText(/Changes wait until morning/)).toBeVisible();
      await expect(page.getByText(/· locked/).first()).toBeVisible();
      // The gate itself: mutating tools are withdrawn from the session's tool
      // list at Night while the Wake action stays available.
      const context = await turnContext(page.request, sessionId);
      expect(context.session.phase).toBe('night');
      const plant = context.tools?.find((tool) => tool.name === 'plant_field');
      expect(
        plant?.available,
        'the gate withdraws the planting tool at Night',
      ).toBe(false);
      const endPhase = context.tools?.find((tool) => tool.name === 'end_phase');
      expect(
        endPhase?.available,
        'ending the phase stays available',
      ).toBe(true);
      // A preview does not apply the gate: it answers for the same call.
      const previews = await previewCalls(page.request, sessionId, [
        { name: 'plant_field', args: {} },
      ]);
      const previewCode = (previews[0] as unknown as { code?: string })
        ?.code;
      expect(
        previewCode,
        'the batch preview never says the call is phase-blocked',
      ).not.toBe('PHASE_NOT_ALLOWED');
      // Results (stage 5): the gate itself refuses a Night mutation with
      // PHASE_NOT_ALLOWED and a night reason at the dispatcher choke point.
      const refusal = await submitTurn(page.request, sessionId, [
        { name: 'plant_field', args: {} },
      ]);
      expect(refusal.ok, 'a Night mutation is refused').toBe(false);
      expect(refusal.results[0]?.code).toBe('PHASE_NOT_ALLOWED');
      test.fail(
        true,
        'gap: the refusal is only a disabled chip - a Night mutation cannot be attempted from the UI, so no plain refusal receipt with the blocking phase is shown, and the dry-run preview does not report the gate either',
      );
      await expect(
        page.getByText(/Night is closed for changes/),
      ).toBeVisible();
      await expect(page.getByText(/Nothing changed/)).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('Reads stay live and dry-run previews leave state unchanged during Night.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await expect(
        page.getByText('Night - the farm is settling.'),
      ).toBeVisible();
      await openTray(page, 'Journal');
      await expect(
        page.getByRole('region', { name: /Journal/ }).first(),
      ).toBeVisible();
      const before = await turnContext(page.request, sessionId);
      const detail = await sessionDetail(page.request, sessionId);
      expect(detail.context, 'a read answers at Night').toBeDefined();
      const previews = await previewCalls(page.request, sessionId, [
        { name: 'plant_field', args: {} },
      ]);
      expect(previews.length, 'the dry run answers at Night').toBeGreaterThan(
        0,
      );
      const after = await turnContext(page.request, sessionId);
      expect(
        after.turnId,
        'a preview consumes no turn and changes nothing',
      ).toBe(before.turnId);
      expect(after.session.day).toBe(before.session.day);
      expect(after.session.phase).toBe(before.session.phase);
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('Reads stay live and dry-run previews leave state unchanged during Night. - dry_run tool', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      const before = await turnContext(page.request, sessionId);
      expect(before.session.phase).toBe('night');
      const dryRun = await submitTurn(page.request, sessionId, [
        { name: 'buy_machine', args: { dry_run: true } },
      ]);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day, 'a dry run leaves the day unchanged').toBe(
        before.session.day,
      );
      expect(after.session.phase, 'a dry run leaves the phase unchanged').toBe(
        before.session.phase,
      );
      test.fail(
        true,
        'gap: FB-02-01 (Medium) - a dry_run of a mutating tool is refused at Night with PHASE_NOT_ALLOWED even though invokeDryRun is side-effect free and the documented contract says dry-run previews remain callable; FB-02-02 (Low) - the Night tool list advertises the mutation anyway',
      );
      expect(
        dryRun.results[0]?.code,
        'a dry-run preview is not phase-blocked',
      ).not.toBe('PHASE_NOT_ALLOWED');
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('Advancing out of Night works while the gate is active and settles the night.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      const before = await turnContext(page.request, sessionId);
      expect(before.session.phase).toBe('night');
      await page.getByRole('button', { name: 'Wake to morning' }).click();
      await expect
        .poll(
          async () =>
            (await turnContext(page.request, sessionId)).session.phase,
          { message: 'the gate releases into morning' },
        )
        .toBe('morning');
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day).toBe(before.session.day + 1);
      const plant = await submitTurn(page.request, sessionId, [
        { name: 'plant_field', args: {} },
      ]);
      expect(
        plant.results[0]?.code,
        'the mutation gate is released in the morning',
      ).not.toBe('PHASE_NOT_ALLOWED');
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('No shortcut, alias label or batch step mutates the farm during Night, and the batch preview says so first.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      const before = await turnContext(page.request, sessionId);
      const blocked = (before.tools ?? [])
        .filter((tool) => !tool.available && !tool.readOnly)
        .map((tool) => tool.name);
      expect(
        blocked.length,
        'Night withdraws the mutating tools from the session',
      ).toBeGreaterThan(0);
      // Results (stage 7): a batch re-enters the gate per call and rolls back,
      // so a Night batch cannot mutate the farm or advance the phase.
      const cashBefore = before.finance?.cashCents;
      const batch = await submitTurn(page.request, sessionId, [
        { name: 'plant_field', args: {} },
        { name: 'end_phase', args: {} },
      ]);
      expect(batch.ok, 'a Night batch with a mutation is refused').toBe(false);
      const afterBatch = await turnContext(page.request, sessionId);
      expect(
        afterBatch.session.phase,
        'the batch never advances the phase',
      ).toBe('night');
      expect(afterBatch.finance?.cashCents, 'the batch changes no cash').toBe(
        cashBefore,
      );
      await openTray(page, 'Plan');
      await expect(
        page.getByRole('tab', { name: /^Plan/ }),
      ).toHaveAttribute('aria-selected', 'true');
      test.fail(
        true,
        'gap: the tools are withdrawn and the dispatcher would refuse a blocked call, but the Plan tray has no per-step "allowed at night / blocked" chip and its Run plan button stays enabled; the preview does not check the gate, so it previews a night-blocked step as OK',
      );
      await expect(page.getByText(/blocked at night/)).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('The preview names the action, the target and "would change: nothing" before it runs.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await expect(
        page.getByText('Night - the farm is settling.'),
      ).toBeVisible();
      test.fail(
        true,
        'gap: the Night desk has no preview control; the dry-run preview lives only inside an action dialog, and mutating actions are disabled at Night so their dialog cannot open',
      );
      await expect(
        page.getByRole('button', { name: /Preview tomorrow/ }),
      ).toBeVisible();
      await expect(
        page.getByText(/would change: nothing/),
      ).toBeVisible();
      await expect(
        page.getByText(/Preview - nothing has changed/),
      ).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('A refused mutation shows a "nothing changed" receipt and re-reads the card, never a success toast.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await expect(
        page.getByText('Night - the farm is settling.'),
      ).toBeVisible();
      await expect(page.getByText(/Turn resolved|That is done/)).toHaveCount(0);
      test.fail(
        true,
        'gap: Night disables mutating chips before they open, so the player never gets a refusal receipt; the only refusal is a raw API code and no card re-read follows an attempt',
      );
      await expect(page.getByText(/Nothing changed/)).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('The batch send is blocked while any step is night-blocked, and the blocked step is named.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await openTray(page, 'Plan');
      await expect(
        page.getByRole('tab', { name: /^Plan/ }),
      ).toHaveAttribute('aria-selected', 'true');
      test.fail(
        true,
        'gap: the Plan tray has no per-step night check and never names a blocked step before sending; the refusal only arrives from the API after the batch is submitted',
      );
      await expect(page.getByText(/blocked at night/)).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test('At 360 px the Night desk and blocked-action sheet have no horizontal overflow and locked verbs keep 44 px targets.', async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await expect(
        page.getByText('Night - the farm is settling.'),
      ).toBeVisible();
      await noOverflow360(page);
      test.fail(
        true,
        'gap: there is no blocked-action sheet, and the Night desk buttons (Wake to morning, chips) are 28-32 px tall, below the 44 px target',
      );
      const height = await page
        .getByRole('button', { name: 'Wake to morning' })
        .evaluate((button) =>
          Math.round(button.getBoundingClientRect().height),
        );
      expect(height).toBeGreaterThanOrEqual(44);
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });

  test("Axe reports no serious or critical violations with the blocked-action sheet open; locked verbs' names match their visible chips.", async ({
    page,
  }) => {
    const sessionId = await nightFarm(page);
    try {
      await expect(
        page.getByText('Night - the farm is settling.'),
      ).toBeVisible();
      await axeClean(page);
      test.fail(
        true,
        'gap: locked verbs are plain badges with a title, not buttons that open an explanation sheet named "Plant corn, blocked at night"',
      );
      await expect(
        page.getByRole('dialog', { name: /blocked/i }),
      ).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId).catch(() => undefined);
    }
  });
});
