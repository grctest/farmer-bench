import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openSession,
  previewCalls,
  stopSession,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { dryRunIsShadowed, phaseLockRefusal } from '../../../support/probes.ts';

/**
 * Locks-deadlines-dryrun farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Desk rail with deadline chips and a lock
 * banner, the Preview button in every action dialog, and the preview panel
 * with its no-change stamp. The three-strike counter appears on the action's
 * own card.
 *
 * Analysis (Partially supported): the action dialog already runs an engine dry
 * run on Review and shows the state hash, and the nearest deadline and the
 * guard locks are published, but there is no deadline rail, no lock banner on
 * the action surface and no explicit Preview/Commit choice.
 *
 * Results (prompt_results/agent-extra-readiness/operations/locks-deadlines-dryrun-farmer):
 * all three protections are live and agent-visible - the three-strike lock
 * returns LIMIT_REACHED with lockedUntilPhase and the clearing phase/tick,
 * named deadlines reach the observation with validated enabling tools, and dry
 * runs execute on cloned state; findings 1 medium, 3 low - the advance_one_day
 * preview is unfaithful and round-free (F1), rest_until_fit is documented but
 * unregistered (F2), boundary rejections do not feed the lock (F3) and the
 * dry-run context is shared (F4).
 */
const prompt = loadPrompt('extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A locked action names the phase that unlocks it, when the engine provides it.', async ({
    page,
  }) => {
    await startFarm(page);
    // The action dialog is the surface a lock should appear on.
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    test.fail(
      true,
      'gap: the action dialog never marks a lock - no banner names the unlocking phase or the attempts used; guardStateView publishes clearingPhase but it is shown only in the integrity desk and the Night card. The engine metadata is live (stage 3): LIMIT_REACHED carries lockedUntilPhase plus the clearing phase/tick, though F3 (Low) means boundary rejections never increment the strike count',
    );
    await page.keyboard.press('Escape');
    // The engine refuses a Night mutation and names the phase boundary.
    await phaseLockRefusal(page);
    await expect(page.getByText(/locked until .*phase/i).first()).toBeVisible();
  });

  test('Deadlines are visible before the player acts, with days remaining and the consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/^Needs you \(\d+\)/)).toBeVisible();
    const pin = page.locator('[title^="Nearest deadline"]');
    if ((await pin.count()) > 0) {
      await expect(pin.first()).toContainText(
        /in \d+d|\d+d late|date not published/,
      );
    }
    test.fail(
      true,
      'gap: the pinned deadline is a Badge that reads only kind and days (deadline-pin.ts:27-49) - it cannot be opened and never shows the amount, affected records or due day the engine publishes',
    );
    await expect(
      page.getByRole('button', { name: /Nearest deadline/ }),
    ).toBeVisible();
  });

  test('A dry run returns a faithful preview and leaves live state unchanged.', async ({
    page,
  }) => {
    // Results: withDryRun clones state and args, so the general preview leaves
    // live state untouched (proved by the probe).
    await dryRunIsShadowed(page);
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      const previews = await previewCalls(page.request, sessionId, [
        { name: 'advance_one_day', args: {} },
      ]);
      const after = await turnContext(page.request, sessionId);
      expect(
        after.session.day,
        'a preview consumes no day',
      ).toBe(before.session.day);
      expect(previews.length).toBeGreaterThan(0);
      test.fail(
        true,
        'gap: F1 (Medium) - advance_one_day is special-cased to return stateChanged: false and an empty previewChanges before the real advance, and it bypasses chargeSessionRound, so the preview is both unfaithful and free',
      );
      expect(
        previews[0]?.stateChanged,
        'the day-advance preview reports the change the phase cascade would make',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Only tools the engine marks as dry-runnable offer a preview, and the rest explain why not.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await action.getByText('How this works').click();
    // Whichever branch applies, the dialog explains what Review will do.
    await expect(
      action.getByText(
        /Review runs it on a copy first|This cannot be previewed; confirming acts right away/,
      ),
    ).toBeVisible();
  });

  test('Observations reflect lock and deadline state after each call.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      await openSession(page, sessionId);
      const before = await turnContext(page.request, sessionId);
      expect(before.turnId.length).toBeGreaterThan(0);
      test.fail(
        true,
        'gap: the turn context publishes guards and deadlines, but no per-call lock or deadline observation is rendered in Guided Farm after a call',
      );
      await expect(
        page.getByText(/attempts? used|locked until/i).first(),
      ).toBeVisible();
    } finally {
      await page.request.delete(`/api/sessions/${sessionId}`);
    }
  });

  test('No raw tool name, result code or JSON appears on a player surface; the locked action is named in plain words and its code lives only in the details disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the action dialog prints the tool name in its heading and the outcome banner keeps engine result codes on the surface; there is no locked-action banner with a details disclosure',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action
        .getByText(/Nothing has changed yet|Would change:|No preview|does not accept a dry run/)
        .first(),
    ).toBeVisible();
    await expect(action.getByText(/Locked until/)).toBeVisible();
    await expect(action.getByText(/\b[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/)).toHaveCount(0);
  });

  test('The preview is a distinct, labelled stage with a no-change stamp, reached with the same bounded inputs as commit, and Escape returns focus to the form.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the preview is the wizard review step - a list of outcome banners and a hash line - not a separately labelled panel with a no-change stamp, and Escape closes the whole action dialog instead of returning to the form',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/Preview - nothing has changed/)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action).toBeVisible();
  });

  test('A locked or unpublishable deadline states what the engine knows (phase, due day) and never a fabricated countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    // The pin only prints a countdown the engine published; an undated
    // deadline says so, and nothing ever reads as due today by default.
    const pin = page.locator('[title^="Nearest deadline"]');
    if ((await pin.count()) > 0) {
      await expect(pin.first()).toContainText(
        /in \d+d|\d+d late|date not published/,
      );
    }
    await expect(page.getByText(/\bdue today\b/)).toHaveCount(0);
    test.fail(
      true,
      'gap: the pinned deadline is a Badge, not a detail - the due day, amount and affected records the engine publishes are never shown, and a lock names no phase on the action surface',
    );
    await expect(page.getByText(/due day \d+/).last()).toBeVisible();
  });

  test('A test names the dry-run safety: a preview leaves the session state unchanged and the post-preview cards match the before state.', async ({
    page,
  }) => {
    await dryRunIsShadowed(page);
  });
});
