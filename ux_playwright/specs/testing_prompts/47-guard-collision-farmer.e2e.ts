import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, batchRollsBack, noOverflow360 } from '../../support/probes.ts';

/**
 * Guard-collision farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Collision drill card on the Integrity desk.
 * It shows four lock chips (rounds, tool name, bankruptcy, phase), a "spend the
 * last round" control, a fake tool-name field, a "drain the bank" control and a
 * Night toggle, plus two receipt columns labelled Engine door and Dispatcher
 * door with a parity badge between them.
 *
 * Analysis (Partially supported): the Integrity desk already shows guard locks,
 * six probe families, divergence rows and acknowledgeable findings, and the
 * action receipt explains a refusal code beside a state-hash witness; but there
 * is no Collision drill, no four lock chips, no engine-door/dispatcher-door
 * receipt pair, no parity badge and no recovery row.
 *
 * Results (prompt_results/testing-readiness/guard-collision-farmer): partially
 * functional; findings 0 critical, 0 high, 0 medium, 3 low - the published
 * guard precedence differs from the implemented order (F47-1), the four-guard
 * parity model does not match the architecture because guards short-circuit
 * and the facade path carries no guard codes (F47-2), and the third identical
 * unknown call returns LIMIT_REACHED with lockedUntilPhase before UNKNOWN_TOOL
 * (F47-3). Rejections are deterministic, charge a round and write no farm
 * state.
 */
const prompt = loadPrompt('testing_prompts/47-guard-collision-farmer.md');

/** The envelope witness the dispatcher adds when a call left state untouched. */
interface WitnessedResult extends TurnResultView {
  readonly stateHash?: string;
  readonly stateHashBefore?: string;
  readonly navCents?: number;
  readonly navCentsBefore?: number;
}

/** The Integrity desk, where the collision drill would live. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

/** Open the "Try it" evidence drawer with the six probe families. */
async function probeDrawer(page: Page): Promise<Locator> {
  const office = await integrityDesk(page);
  await office.getByRole('button', { name: /^Try it/ }).first().click();
  const drawer = page.getByRole('dialog', { name: /Try it - integrity probes/ });
  await expect(drawer.getByText('Probe families')).toBeVisible();
  return drawer;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('All four guards are observed on one call and the receipt lists them.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    // The probe catalogue already has a phase-lock and a gate family.
    await expect(drawer.getByText('Phase lock', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Gate', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: F47-1/F47-2 - there is no collision drill that trips the round, tool-name, bankruptcy and phase guards together: guards are first-match returns by design, so they cannot all fire on one call, and the published precedence does not match the implemented order. The six probe families are derived from past journal witnesses, and no receipt lists the guards observed',
    );
    await expect(drawer.getByText(/guards observed/i)).toBeVisible();
  });

  test('The engine door and the dispatcher door report the same winning code for the same state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk is explicit that only the dispatcher path is observable.
    await expect(
      office.getByText(/the dispatcher rejects an invalid call/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F47-2 - only one dispatch path is exposed to the client, so there are no Engine door and Dispatcher door receipts to compare: the shared guard core is the dispatcher and scripted agent, while the engine facade returns a FarmRun and silently no-ops on bankruptcy with no guard codes',
    );
    await expect(office.getByText('Engine door')).toBeVisible();
    await expect(office.getByText('Dispatcher door')).toBeVisible();
    await expect(office.getByText(/parity: match/i)).toBeVisible();
  });

  test('The state hash and ledger total are identical before and after the rejection.', async ({
    page,
  }) => {
    await startFarm(page);
    // The batch probe proves a failed batch applies no row and moves no cash.
    await batchRollsBack(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = (await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ])) as WitnessedResult;
      expect(result.ok, 'an unknown tool is refused').toBe(false);
      expect(result.stateHash, 'the envelope witnesses the state hash').toBeTruthy();
      expect(
        result.stateHashBefore,
        'the refusal witnesses state before = after',
      ).toBe(result.stateHash);
      expect(result.navCentsBefore, 'NAV before = after').toBe(result.navCents);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents,
        'cash is unchanged by the rejection',
      ).toBe(before.context?.finance?.cashCents);
      expect(
        after.context?.session.roundsLeft,
        'the rejection charges exactly one session round',
      ).toBe((before.context?.session.roundsLeft ?? 0) - 1);
      const office = await integrityDesk(page);
      test.fail(
        true,
        'gap: the wire witnesses the state hash and NAV, but no ledger total is published before or after, so the received receipt has no before/after ledger line',
      );
      await expect(office.getByText(/ledger total: before/i)).toBeVisible();
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The winning code names a guard rather than a generic not-found.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const first = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ]);
      const second = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ]);
      const third = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(first.ok).toBe(false);
      expect(second.ok).toBe(false);
      // F47-3: the third identical unknown call is locked for the phase.
      expect(third.ok).toBe(false);
      expect(
        JSON.stringify(third),
        'the third identical unknown call reports the lock',
      ).toMatch(/LIMIT_REACHED/);
      expect(
        JSON.stringify(third),
        'the lock names the phase that clears it',
      ).toMatch(/lockedUntilPhase/);
      // The refusal is specific enough to explain, but not guard-named.
      expect(first.code.length).toBeGreaterThan(0);
      const office = await integrityDesk(page);
      test.fail(
        true,
        'gap: F47-1/F47-3 - an unknown tool returns the generic unknown-tool refusal - no winning guard is named on the receipt and there is no guard catalogue to link to, while the third identical call quietly becomes a LIMIT_REACHED lock',
      );
      await expect(office.getByText(/winning guard:/i)).toBeVisible();
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A valid call succeeds in the next round after the collision.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const refused = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(refused.ok, 'the collision call is refused').toBe(false);
      const recovered = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
      ]);
      expect(
        recovered.ok,
        `a valid call after the refusal should succeed: ${recovered.code}`,
      ).toBe(true);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or guard code appears alone on a player surface; each code is shown with a plain sentence and its guard name, and raw envelopes sit behind a labelled disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    const text = await office.innerText();
    expect(text, 'the Integrity desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: the desk shows raw tool names and codes without a guard name or plain sentence, and there is no labelled raw-envelope disclosure',
    );
    await expect(
      office.getByText(/technical detail for support/i),
    ).toBeVisible();
  });

  test('Every lock chip shows its value with units ("0 of 8 rounds"), the tool field is a picker with a deliberate unknown-name toggle, and the state hash is short-form with a copy action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no lock chips exist, the unknown-tool field is not a picker with a deliberate toggle, and no short-form state hash with copy is shown; today the guard summary only carries tool, failure dots, locked badge and clearing phase',
    );
    await expect(office.getByText(/\d+ of \d+ rounds/)).toBeVisible();
    await expect(office.getByRole('combobox', { name: /tool/i })).toBeVisible();
    await expect(office.getByRole('button', { name: /copy/i }).first()).toBeVisible();
  });

  test('The expected guards and the winning-by-order note are visible before the attempt, and the two receipt columns replace the preview after it.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    await expect(
      drawer.getByText(/stays untried; nothing is inferred/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F47-1 - there is no collision preview, no winning-by-order note and no receipt columns to replace it; the implemented order (budget, args, payload, unknown tool, declared phase, labor, validation, Night, prerequisite, bankruptcy, availability, failure lock) is not the published contract',
    );
    await expect(
      drawer.getByText(/first guard in order wins the code/i),
    ).toBeVisible();
  });

  test('The parity badge is permanent and the divergence card holds both codes until acknowledged.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    // The divergence log already lists recorded conflicts.
    await expect(drawer.getByText('Divergence log')).toBeVisible();
    test.fail(
      true,
      'gap: F47-2 - no parity badge exists, and the divergence log lists recorded divergences rather than holding two door codes until acknowledged',
    );
    await expect(
      drawer.getByText(/parity: (match|divergence)/i),
    ).toBeVisible();
    await expect(
      drawer.getByRole('button', { name: /acknowledge/i }).first(),
    ).toBeVisible();
  });

  test('Both doors share one receipt grammar; Escape returns focus from the disclosure, and the parity result is text, never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    const opener = office.getByRole('button', { name: /^Try it/ }).first();
    await opener.click();
    const drawer = page.getByRole('dialog', {
      name: /Try it - integrity probes/,
    });
    await expect(drawer).toBeVisible();
    // The evidence sheet already closes on Escape and restores its opener.
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
    test.fail(
      true,
      'gap: there are no two door receipts, no raw-envelope disclosure to Escape from and no parity result',
    );
    await expect(drawer.getByText(/parity: (match|divergence)/i)).toBeVisible();
  });

  test('At 360 px the receipt columns stack without truncating a code, and an axe scan of the drill reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no receipt columns to stack and no collision drill to scan with axe; only the probe drawer can be measured',
    );
    await expect(drawer.getByText('Engine door')).toBeVisible();
  });

  test('A test names the behaviour: with all four guards tripped, both paths return the same specific code and the state hash and ledger total are unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = (await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ])) as WitnessedResult;
      expect(result.ok).toBe(false);
      expect(
        result.code.length,
        'the refusal carries a specific code',
      ).toBeGreaterThan(0);
      expect(
        result.stateHashBefore,
        'the rejected call witnesses an unchanged state hash',
      ).toBe(result.stateHash);
      const office = await integrityDesk(page);
      test.fail(
        true,
        'gap: F47-2 - only one dispatch path is reachable and the four guards short-circuit by design, so four-guard parity and a ledger-total witness cannot be produced; only the state hash parity is real, and the facade equivalent is a silent no-op on bankruptcy',
      );
      await expect(office.getByText('Engine door')).toBeVisible();
      await expect(office.getByText('Dispatcher door')).toBeVisible();
      await expect(office.getByText(/ledger total/i).first()).toBeVisible();
    } finally {
      await stopSession(request, sessionId);
    }
  });
});
