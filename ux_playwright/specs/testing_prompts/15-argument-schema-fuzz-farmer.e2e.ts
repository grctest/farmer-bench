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
 *
 * Analysis (Partially supported): the guided forms are schema-driven with
 * bounded number inputs, searchable selects and inline errors, the journal
 * receipt keeps dedupe, rollback and ignored-argument lines, and the tool index
 * is searchable.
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
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index).toBeVisible();
    await expect(
      index.getByRole('textbox', { name: 'Search tools' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the tool card shows only a field count - there is no schema summary and no badge for a tool still reduced to `action`, so such a tool is never identified',
    );
    await expect(index.getByText(/only takes an action/i).first()).toBeVisible();
  });

  test('An alias pair resolves to one key and one effect.', async ({ page }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      // The same logical argument sent snake_case and camelCase must reach the
      // handler as one key: both calls answer with the same result code.
      const snake = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      const camel = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { fieldId: 'ux-no-such-field' } },
      ]);
      expect(snake.ok).toBe(false);
      expect(camel.ok).toBe(false);
      expect(
        snake.results[0]?.code,
        'both spellings normalize to the same key',
      ).toBe(camel.results[0]?.code);
      // A pair in one call has one effect: one rejection, no state change.
      const pair = await submitTurn(page.request, sessionId, [
        {
          name: 'plant_crop',
          args: { field_id: 'ux-no-such-field', fieldId: 'ux-no-such-field' },
        },
      ]);
      expect(pair.ok).toBe(false);
      expect(pair.results.length, 'one call, one result').toBe(1);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day).toBe(before.session.day);
      expect(after.session.phase).toBe(before.session.phase);
      expect(after.finance?.cashCents).toBe(before.finance?.cashCents);
      test.fail(
        true,
        'gap: the alias normalization happens silently in the dispatcher - no surface shows which key won or that the other was dropped',
      );
      await openOffice(page, 'Integrity');
      await expect(
        page
          .getByRole('dialog', { name: 'Farm office' })
          .getByText(/field_id .+ fieldId/i)
          .first(),
      ).toBeVisible();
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
      const before = await sessionDetail(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'plant_crop',
          args: { field_id: { nested: 'object' }, acres: 'many' },
        },
      ]);
      expect(result.ok, 'malformed arguments are refused').toBe(false);
      expect(result.code).toMatch(/^[A-Z][A-Z0-9_]+$/);
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.session.day).toBe(before.context?.session.day);
      expect(after.context?.session.phase).toBe(before.context?.session.phase);
      expect(after.context?.finance?.cashCents).toBe(
        before.context?.finance?.cashCents,
      );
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
      'gap: no raw argument editor or validation receipt shows a coercion or a dropped duplicate key - the only raw view is a developer-only JSON disclosure',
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
    const action = await openAction(page, 'plant');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the tool card and dialog carry no phase badge listing the allowed phases - the dialog only disables the action with a reason when out of phase',
    );
    await expect(action.getByText(/allowed phases/i).first()).toBeVisible();
  });

  test('The schema list, raw editor and receipt never show a JSON blob as the only view of an argument; keys are labelled and tool names are humanised.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index.getByRole('textbox', { name: 'Search tools' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no schema list and no raw argument editor, and the tool index prints the raw tool name in monospace beside the label',
    );
    await expect(index.getByText(/raw arguments/i).first()).toBeVisible();
  });

  test('Every numeric argument shows its documented bound and unit, and a coercion or clamp is stated before dispatch.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action).toBeVisible();
    // The form renders real bounded controls.
    await expect(action.getByRole('spinbutton').first()).toBeVisible();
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
      const pair = await submitTurn(page.request, sessionId, [
        {
          name: 'plant_crop',
          args: { field_id: 'ux-no-such-field', fieldId: 'ux-no-such-field' },
        },
      ]);
      expect(pair.ok).toBe(false);
      expect(pair.results.length).toBe(1);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.phase).toBe(before.session.phase);
      expect(after.session.day).toBe(before.session.day);
      expect(after.finance?.cashCents).toBe(before.finance?.cashCents);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });
});
