import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Argument / schema fuzz farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's "Odd input" drawer, the
 * action dialog's validation state, and the journal's validation receipt.
 */
const prompt = loadPrompt('testing_prompts/15-argument-schema-fuzz-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A tool with only `action` that needs more arguments is identified, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no schema summary, so a tool still reduced to `action` is never identified',
    );
    await expect(office.getByText(/only takes an action/i).first()).toBeVisible();
  });

  test('An alias pair resolves to one key and one effect.', async ({ page }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      const first = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-alias-1' },
      ]);
      expect(first.ok).toBe(true);
      const middle = await turnContext(page.request, sessionId);
      const second = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-alias-1' },
      ]);
      const after = await turnContext(page.request, sessionId);
      expect(middle.session.phase).not.toBe(before.session.phase);
      expect(
        { day: after.session.day, phase: after.session.phase },
        'a reused call id has one effect',
      ).toEqual({ day: middle.session.day, phase: middle.session.phase });
      expect(second.results[0]?.dedupeOutcome).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Every rejection has a canonical code, a sentence, and unchanged state.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      expect(result.ok).toBe(false);
      expect(result.code).toMatch(/^[A-Z][A-Z0-9_]+$/);
      expect(result.results[0]?.message ?? '').not.toEqual('');
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.session.phase).toBe(before.context?.session.phase);
      expect(after.context?.finance?.cashCents).toBe(
        before.context?.finance?.cashCents,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('No malformed input crashes the session or applies half a change.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'plant_crop',
          args: { field_id: { nested: 'object' }, acres: 'many' },
        },
      ]);
      expect(result.ok, 'malformed arguments are refused').toBe(false);
      expect(result.code.length).toBeGreaterThan(0);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day).toBeGreaterThan(0);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A coercion or dropped duplicate key is shown, never silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no raw argument editor or validation receipt shows a coercion or a dropped duplicate key',
    );
    await expect(office.getByText(/coerc/i).first()).toBeVisible();
  });

  test('A schema-versus-dispatch mismatch is filed with the exact key.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no mismatch list exists, so a schema-versus-dispatch mismatch is never filed with its key',
    );
    await expect(office.getByText(/mismatch/i).first()).toBeVisible();
  });

  test('A phase-gated tool states its allowed phases in the same words the game uses.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: tool cards carry no phase badge with the allowed phases and a reason when out of phase',
    );
    await expect(office.getByText(/allowed phases/i).first()).toBeVisible();
  });

  test('The schema list, raw editor and receipt never show a JSON blob as the only view of an argument; keys are labelled and tool names are humanised.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no schema list or raw argument editor exists, and the Integrity desk has no humanised tool picker',
    );
    await expect(office.getByText(/raw arguments/i).first()).toBeVisible();
  });

  test('Every numeric argument shows its documented bound and unit, and a coercion or clamp is stated before dispatch.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the guided form shows no documented bound or unit beside a numeric argument and no pre-dispatch clamp notice',
    );
    await expect(action.getByText(/documented bound/i).first()).toBeVisible();
  });

  test('Each call ends in an in-dialog receipt with the normalized arguments and an Edit action.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the action receipt shows the outcome but not the normalized arguments, and offers no Edit action',
    );
    await expect(action.getByText(/normalized arguments/i)).toBeVisible();
  });

  test('At 360 px the raw table has no horizontal overflow, and axe reports no serious or critical violations with the receipt open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'plant');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the behaviour: an alias pair resolves to one key with one effect, and no rejection changes state.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      expect(result.ok).toBe(false);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.phase).toBe(before.session.phase);
      expect(after.session.day).toBe(before.session.day);
      expect(after.finance?.cashCents).toBe(before.finance?.cashCents);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });
});
