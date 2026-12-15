import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type SessionDetailView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Guard-collision farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Collision drill card on the Integrity desk.
 * It shows four lock chips (rounds, tool name, bankruptcy, phase), a "spend the
 * last round" control, a fake tool-name field, a "drain the bank" control and a
 * Night toggle, plus two receipt columns labelled Engine door and Dispatcher
 * door with a parity badge between them.
 */
const prompt = loadPrompt('testing_prompts/47-guard-collision-farmer.md');

/** The Integrity desk is where the collision drill would live. */
async function openIntegrity(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

interface SpatialSlice {
  readonly liveChecksum?: string;
}

function spatialOf(detail: SessionDetailView): SpatialSlice | undefined {
  return (detail.context as unknown as { spatial?: SpatialSlice }).spatial;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('All four guards are observed on one call and the receipt lists them.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no collision drill that trips the round, tool-name, bankruptcy and phase guards together, and no receipt lists the guards observed',
    );
    await expect(office.getByText(/guards observed/i)).toBeVisible();
  });

  test('The engine door and the dispatcher door report the same winning code for the same state.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: only one dispatch path is exposed to the client; there are no Engine door and Dispatcher door receipts to compare',
    );
    await expect(office.getByText('Engine door')).toBeVisible();
    await expect(office.getByText('Dispatcher door')).toBeVisible();
  });

  test('The state hash and ledger total are identical before and after the rejection. - state hash and cash', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok, 'an unknown tool is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        spatialOf(after)?.liveChecksum,
        'the canonical state hash is unchanged by the rejection',
      ).toBe(spatialOf(before)?.liveChecksum);
      expect(
        after.context?.finance?.cashCents,
        'cash is unchanged by the rejection',
      ).toBe(before.context?.finance?.cashCents);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The state hash and ledger total are identical before and after the rejection. - ledger total', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: the wire publishes no ledger total for a rejection, so only the state hash and cash can be witnessed; the received receipt has no before/after ledger line',
    );
    await expect(office.getByText(/ledger total: before/i)).toBeVisible();
  });

  test('The winning code names a guard rather than a generic not-found.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no collision runs, so no winning code exists; an unknown tool simply returns the generic unknown-tool refusal',
    );
    await expect(office.getByText(/winning guard:/i)).toBeVisible();
  });

  test('A valid call succeeds in the next round after the collision.', async ({
    page,
  }) => {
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
    const office = await openIntegrity(page);
    const text = await office.innerText();
    expect(text, 'the Integrity desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: the Integrity desk shows raw tool names and codes without a guard name or plain sentence, and there is no labelled raw-envelope disclosure',
    );
    await expect(office.getByText(/technical detail for support/i)).toBeVisible();
  });

  test('Every lock chip shows its value with units ("0 of 8 rounds"), the tool field is a picker with a deliberate unknown-name toggle, and the state hash is short-form with a copy action.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no lock chips exist, the unknown-tool field is not a picker with a deliberate toggle, and no short-form state hash with copy is shown',
    );
    await expect(office.getByText(/\d+ of \d+ rounds/)).toBeVisible();
  });

  test('The expected guards and the winning-by-order note are visible before the attempt, and the two receipt columns replace the preview after it.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no collision preview, no winning-by-order note and no receipt columns to replace it',
    );
    await expect(
      office.getByText(/first guard in order wins the code/i),
    ).toBeVisible();
  });

  test('The parity badge is permanent and the divergence card holds both codes until acknowledged.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no parity badge exists, and the divergence log (in the Try-it drawer) lists recorded divergences rather than holding two door codes until acknowledged',
    );
    await expect(office.getByText(/parity: (match|divergence)/i)).toBeVisible();
  });

  test('Both doors share one receipt grammar; Escape returns focus from the disclosure, and the parity result is text, never colour alone.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there are no two door receipts, no disclosure to Escape from and no parity result',
    );
    await expect(office.getByText(/parity: (match|divergence)/i)).toBeVisible();
  });

  test('At 360 px the receipt columns stack without truncating a code, and an axe scan of the drill reports no serious/critical violations.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there are no receipt columns to stack and no collision drill to scan with axe',
    );
    await expect(office.getByText('Engine door')).toBeVisible();
  });

  test('A test names the behaviour: with all four guards tripped, both paths return the same specific code and the state hash and ledger total are unchanged.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok).toBe(false);
      expect(
        result.code.length,
        'the refusal carries a specific code',
      ).toBeGreaterThan(0);
      const after = await sessionDetail(request, sessionId);
      expect(spatialOf(after)?.liveChecksum).toBe(
        spatialOf(before)?.liveChecksum,
      );
      test.fail(
        true,
        'gap: only one dispatch path is reachable, so four-guard parity and a ledger-total witness cannot be produced; the state hash alone is unchanged',
      );
      await expect(office.getByText('Engine door')).toBeVisible();
      await expect(office.getByText('Dispatcher door')).toBeVisible();
    } finally {
      await stopSession(request, sessionId);
    }
  });
});
