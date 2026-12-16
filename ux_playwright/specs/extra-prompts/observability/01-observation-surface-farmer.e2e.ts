import type { Page } from '@playwright/test';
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
 * Observation-surface farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm Desk "Needs you" queue, the
 * readiness card, the pending-inputs card, the cash-flow strip, the domain
 * strip, the slice drawer, and a journal line whenever the desk refreshes. A
 * stale-phase banner above the desk when the cached view predates the current
 * phase.
 *
 * Analysis (Partially supported): the Farm Desk now has a freshness stamp, a
 * "Needs you" queue, a labelled cash strip, an active-domain strip, pending
 * inputs and a reconciled opportunity board, but there is no readiness card,
 * slice drawer, pin, cached/live toggle, coverage-gap card or explicit
 * refresh, and several engine slices still never reach the desk.
 *
 * Results (prompt_results/agent-extra-readiness/observability/observation-surface-farmer):
 * PASS WITH FINDINGS - readiness, pendingInputs, cashFlow and domains do reach
 * the observation, but the provider prompt builds it without the seed, delta
 * mode omits slices and some actionable slices carry no enabling tool; findings
 * 2 high, 9 medium, 4 low (F-01..F-15).
 */
const prompt = loadPrompt('extra-prompts/observability/01-observation-surface-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request, {
    seed: 'ux-observe-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** The observation payload as text, for field-presence assertions. */
async function observationText(page: Page, sessionId: string): Promise<string> {
  const observed = await submitTurn(page.request, sessionId, [
    { name: 'get_observation' },
  ]);
  expect(observed.ok, `get_observation answers: ${observed.code}`).toBe(true);
  return JSON.stringify(observed);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every actionable slice on the desk names an enabling action, or explicitly states that none exists.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/^Needs you \(\d+\)$/)).toBeVisible();
    // Results layer (stage 2): readiness, pending inputs and cash flow really
    // are assembled into the observation.
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      expect(text, 'readiness is observed').toContain('"readiness"');
      expect(text, 'pending inputs are observed').toContain('"pendingInputs"');
      expect(text, 'cash flow is observed').toContain('"cashFlow"');
    });
    test.fail(
      true,
      'gap: a row renders its verb only when the tool is available, so a blocked row silently loses both the verb and its reason; there is no slice drawer and no "no tool for this" line; F-03 (medium) - pendingInputs, cashFlow, tax, carryover and reviewBacklog carry no enablingTool',
    );
    await expect(page.getByText(/no action exists|no tool for this/i)).toBeVisible();
  });

  test('Cached slices show the phase they were built and are visually distinct from live ones.', async ({
    page,
  }) => {
    await startFarm(page);
    // The desk-wide stamp names the phase and day it was built.
    await expect(page.getByText(/Built at \w+, day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: only one desk-wide freshness label exists - individual slices carry no Cached/Live source badge, so a cached slice is not visually distinct from a live one; F-02 (high) - delta mode omits readiness, pendingInputs, cashFlow, opportunities and domains',
    );
    await expect(page.getByText(/Cached at \w+/)).toBeVisible();
  });

  test('Every active domain appears in the domain strip, with a slice link or a visible gap.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.locator('summary', { hasText: 'Active domains' }).click();
    const details = page.locator('details', { hasText: 'Active domains' });
    await expect(details.getByText(/active domains/i).first()).toBeVisible();
    await expect(
      details.getByText(/only active domains are published/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the domain strip is a list of bare badge chips - no chip links to a slice and no gap marker is shown for a domain without one; F-04 (medium) - domains is a closed legacy list, so active seams with live slices (coop, valueAdded, water, climate...) never appear',
    );
    await expect(details.getByRole('link').first()).toBeVisible();
  });

  test('A value the engine does not publish shows an honest "not reported" state instead of a UI estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    // Committed cash is explicitly unavailable, never zero or a guess.
    await expect(page.getByText('Committed')).toBeVisible();
    await expect(
      page.getByText(/Not published - the observation carries no committed cash/),
    ).toBeVisible();
  });

  test('Readiness, pending inputs and cash flow each appear with units and settled/estimate labels.', async ({
    page,
  }) => {
    await startFarm(page);
    // Cash is published with its unit and a settled state...
    await expect(page.getByText('Cash on hand')).toBeVisible();
    await expect(page.getByText(/^\$/).first()).toBeVisible();
    // ...but there is no readiness card on the desk.
    test.fail(
      true,
      'gap: the cash strip carries settled values and an estimate label, but there is no readiness card, and pending inputs render only when the engine has some (as raw product ids, without units); F-11 (medium) - readiness reason codes are not the accepted care-task ids',
    );
    await expect(page.getByRole('heading', { name: /readiness/i })).toBeVisible();
  });

  test('The desk header count always matches the visible rows.', async ({
    page,
  }) => {
    await startFarm(page);
    const heading = page.getByText(/^Needs you \(\d+\)$/);
    await expect(heading).toBeVisible();
    const total = Number((await heading.innerText()).match(/\((\d+)\)/)?.[1]);
    const inline = await heading
      .locator('xpath=following-sibling::ul[1]')
      .locator('li')
      .count();
    if (total > 6) {
      expect(inline, 'six rows render inline').toBe(6);
      await expect(page.getByText(`${total - 6} more waiting`)).toBeVisible();
    } else {
      expect(inline, 'every row renders when the queue is short').toBe(total);
    }
  });

  test('Every slice action ends in an in-dialog receipt with the changed fields and the new phase stamp.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/^Needs you \(\d+\)$/)).toBeVisible();
    test.fail(
      true,
      'gap: slice rows open a tool or a record, not a slice drawer; no in-dialog receipt carries changed fields and a phase stamp',
    );
    await expect(page.getByText(/desk rebuilt at/i)).toBeVisible();
  });

  test('Entity jump targets are pickers with state, and cached/live is an explicit two-option choice; no typed id is required.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText('Farm desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cached/live toggle and no entity picker with state; rows expose only a tool or record button',
    );
    await expect(page.getByText(/^Show (live|cached)$/)).toBeVisible();
  });

  test('At 360 px the strips stack without overflow, targets are 44 px, and axe is clean for serious/critical issues on the desk and drawer.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText('Farm desk')).toBeVisible();
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no slice drawer to open, and 44 px targets are not enforced on the desk rows',
    );
    await axeClean(page);
    await expect(
      page.getByRole('button', { name: /open .*slice/i }).first(),
    ).toBeVisible();
  });

  test('A test names the freshness rule: a cached slice built in the morning shows its stamp and turns stale when the phase advances, while a live refresh replaces values without blanking the old ones on failure.', async ({
    page,
  }) => {
    await startFarm(page);
    // The stamp is real and names both phase and day.
    await expect(page.getByText(/Built at \w+, day \d+/)).toBeVisible();
    // Results layer (stage 7): the phase really advances, so a stamp can go
    // stale - the context publishes builtAt from the phase it was built in.
    await engineSession(page, async (sessionId) => {
      const before = await turnContext(page.request, sessionId);
      await advanceSession(page.request, sessionId, 'phase');
      const after = await turnContext(page.request, sessionId);
      expect(
        after.session.phase,
        'advancing moves the session to a new phase',
      ).not.toBe(before.session.phase);
    });
    test.fail(
      true,
      'gap: freshness is a static label; there is no stale banner, refresh action or cached/live distinction, so the phase-advance rule and the keep-on-failure promise cannot be exercised',
    );
    await expect(page.getByRole('button', { name: /Refresh/ })).toBeVisible();
  });
});
