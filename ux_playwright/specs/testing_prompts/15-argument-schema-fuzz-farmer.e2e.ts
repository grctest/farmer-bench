import type { Page } from '@playwright/test';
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
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Argument / schema fuzz farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's "Odd input" drawer, the
 * action dialog's validation state, and the journal's validation receipt.
 *
 * Analysis (Partially supported): the guided forms are schema-driven with
 * bounded number inputs, searchable selects and inline errors, the journal
 * receipt keeps dedupe, rollback and ignored-argument lines, and the tool index
 * is searchable. But a student has no raw-argument editor, no
 * normalized-arguments preview, no per-tool schema summary or fallback badge,
 * no mismatch list, and alias normalization happens silently in the dispatcher
 * with nothing on screen to show it.
 *
 * Results (prompt_results/testing-readiness/argument-schema-fuzz-farmer):
 * partially functional; findings 0 critical, 0 high, 6 medium, 4 low - FZ-01
 * provider schema drops camelCase aliases its required clauses name, FZ-02
 * most generated keys are untyped and handlers default wrong types, FZ-03
 * required alternatives test presence not a usable value, FZ-04 dispatch schema
 * includes non-argument tokens, FZ-05 get_memory rejects its own action, FZ-06
 * conflicting snake/camel duplicates silently lose one value (medium); FZ-07
 * inconsistent dry-run, FZ-08 incomplete generated bounds, FZ-09 duplicate
 * result-code literal, FZ-10 legacy codes normalized contrary to the doc (low).
 */
const prompt = loadPrompt('testing_prompts/15-argument-schema-fuzz-farmer.md');

/** Submit one call in a fresh session; return the result and cash either side. */
async function callOnce(
  page: Page,
  call: { name: string; args: Record<string, unknown> },
): Promise<{
  ok: boolean;
  code: string;
  toolCode: string | undefined;
  message: string | undefined;
  cashBefore: number;
  cashAfter: number;
}> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    const before = await sessionDetail(page.request, sessionId);
    const result = await submitTurn(page.request, sessionId, [call]);
    const after = await sessionDetail(page.request, sessionId);
    const first = result.results[0];
    return {
      ok: result.ok,
      code: result.code,
      toolCode: first?.code,
      message: first?.message,
      cashBefore: before.context?.finance?.cashCents ?? 0,
      cashAfter: after.context?.finance?.cashCents ?? 0,
    };
  } finally {
    await stopSession(page.request, sessionId);
  }
}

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
      'gap: the tool index shows a field count only (tool-index-dialog.tsx:112-115) - there is no schema summary, no fallback badge and no flag for a tool still reduced to `action` that needs more arguments, though the engine can report them (input-schema-fallbacks.ts:1888-1946)',
    );
    await expect(index.getByText(/fallback schema/i).first()).toBeVisible();
    await expect(index.getByText(/needs more arguments/i).first()).toBeVisible();
  });

  test('An alias pair resolves to one key and one effect.', async ({ page }) => {
    await startFarm(page);
    // The same call spelled with camelCase and snake_case settles identically.
    const camel = await callOnce(page, {
      name: 'apply_lime',
      args: { fieldId: 'F-001', tonsPerAcre: 1 },
    });
    const snake = await callOnce(page, {
      name: 'apply_lime',
      args: { field_id: 'F-001', tons_per_acre: 1 },
    });
    expect(snake.toolCode, 'both spellings reach the same handler').toBe(
      camel.toolCode,
    );
    expect(
      snake.cashAfter - snake.cashBefore,
      'both spellings post the same money',
    ).toBe(camel.cashAfter - camel.cashBefore);
  });

  test('Every rejection has a canonical code, a sentence, and unchanged state.', async ({
    page,
  }) => {
    await startFarm(page);
    const wrongType = await callOnce(page, {
      name: 'buy_livestock',
      args: { species: 'feedlot', head: 'very windy' },
    });
    expect(wrongType.ok, 'a wrong type is rejected').toBe(false);
    expect(wrongType.toolCode, 'the rejection has a canonical code').toBe(
      'VALIDATION_ERROR',
    );
    expect(
      (wrongType.message ?? '').length,
      'the rejection carries a sentence',
    ).toBeGreaterThan(0);
    expect(wrongType.cashAfter, 'a rejection changes no cash').toBe(
      wrongType.cashBefore,
    );
  });

  test('No malformed input crashes the session or applies half a change.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cash = before.context?.finance?.cashCents ?? 0;
      // An unknown enum, an oversized count and a malformed batch row.
      const bad = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'dragon', head: 1 } },
      ]);
      expect(bad.ok, 'an unknown species is rejected').toBe(false);
      const half = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
        { name: 'buy_livestock', args: { species: 'dragon', head: 1 } },
      ]);
      expect(half.ok, 'a batch with a malformed row is not ok').toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'no half-applied purchase survives',
      ).toBe(cash);
      // The session still answers after the malformed input.
      const context = await turnContext(page.request, sessionId);
      expect(context.session.phase).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A coercion or dropped duplicate key is shown, never silent.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'buy-livestock');
    const head = action.getByRole('spinbutton').first();
    await head.fill('999999');
    // The stepper clamps to its bound...
    const value = Number(await head.inputValue());
    expect(Number.isFinite(value), 'the value stays numeric').toBe(true);
    test.fail(
      true,
      'gap: clampNumber caps the stepper silently (action-inputs.tsx:509-518) and the receipt never says the value was clamped or which duplicate key won - there is no normalized-arguments line',
    );
    // ...but nothing says so before dispatch.
    await expect(action.getByText(/clamped|coerced/i).first()).toBeVisible();
  });

  test('A schema-versus-dispatch mismatch is filed with the exact key.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Divergence log')).toBeVisible();
    test.fail(
      true,
      'gap: no mismatch list exists - nothing compares the provider-visible schema with what the handler accepted, though AUDITED_TOOL_ARG_KEYS documents each disposition (input-schema-fallbacks.ts:378-668)',
    );
    await expect(office.getByText(/odd input/i).first()).toBeVisible();
    await expect(office.getByText(/mismatch/i).first()).toBeVisible();
  });

  test('A phase-gated tool states its allowed phases in the same words the game uses.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'buy-livestock');
    // The tool card states the phases it runs in.
    await expect(action.getByText(/M\/A\/E|morning|midday|evening/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: phase is a disabled reason in the dialog and a PHASE_NOT_ALLOWED line after a refusal (action-dialog.tsx:315-319; outcome-banner.tsx:517-519), not a phase badge on the tool card listing the allowed phases and the reopen time',
    );
    await expect(action.getByText(/reopens Morning/i)).toBeVisible();
  });

  test('The schema list, raw editor and receipt never show a JSON blob as the only view of an argument; keys are labelled and tool names are humanised.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index.getByRole('textbox', { name: 'Search tools' })).toBeVisible();
    await index
      .getByRole('textbox', { name: 'Search tools' })
      .fill('spray');
    await expect(index.locator('ul button').first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the tool index prints the raw tool name in monospace beside the label (tool-index-dialog.tsx:106-108), and there is no student-facing raw-argument editor at all - only the devMode JSON disclosure (action-dialog.tsx:756-765)',
    );
    await noEngineIds(page);
  });

  test('Every numeric argument shows its documented bound and unit, and a coercion or clamp is stated before dispatch.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'buy-livestock');
    // Bounds and units are generated from the schema hint.
    await expect(action.getByText(/Whole number/).first()).toBeVisible();
    await expect(action.getByText(/\d+ to \d+/).first()).toBeVisible();
    await expect(action.getByText(/head/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a value past the bound is clamped by the stepper with no statement before dispatch and no applied-value line on the receipt',
    );
    await expect(action.getByText(/clamped to/i).first()).toBeVisible();
  });

  test('Each call ends in an in-dialog receipt with the normalized arguments and an Edit action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).first().click();
    const action = page.getByRole('dialog').last();
    await action.getByRole('button', { name: 'Review' }).click();
    // The refusal receipt stays in the dialog.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt shows a verdict and up to four money lines (action-dialog.tsx:860-970) - not the normalized arguments, not an explicit "state changed: no", and it offers "Do another" rather than an Edit action',
    );
    await expect(action.getByText(/normalized/i).first()).toBeVisible();
    await expect(action.getByRole('button', { name: /^Edit$/ })).toBeVisible();
  });

  test('At 360 px the raw table has no horizontal overflow, and axe reports no serious or critical violations with the receipt open.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'buy-livestock');
    await noOverflow360(page, { dialog: true });
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: there is no raw argument table and the receipt surface is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      action.getByRole('table', { name: /arguments/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: an alias pair resolves to one key with one effect, and no rejection changes state.', async ({
    page,
  }) => {
    await startFarm(page);
    // One alias pair: the snake_case spelling has the same effect.
    const camel = await callOnce(page, {
      name: 'apply_lime',
      args: { fieldId: 'F-001', tonsPerAcre: 1 },
    });
    const snake = await callOnce(page, {
      name: 'apply_lime',
      args: { field_id: 'F-001', tons_per_acre: 1 },
    });
    expect(snake.toolCode).toBe(camel.toolCode);
    expect(snake.cashAfter - snake.cashBefore).toBe(
      camel.cashAfter - camel.cashBefore,
    );
    // One rejection: the state is untouched.
    const rejected = await callOnce(page, {
      name: 'buy_livestock',
      args: { species: 'dragon', head: 1 },
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.cashAfter).toBe(rejected.cashBefore);
  });
});
