import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  idempotencyConflict,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Consequence state contract - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Records directory (Consequence records),
 * the entity drawer on every desk, the Journal, the Settlement desk
 * reconciliation and the year-boundary summary.
 *
 * Analysis (Partially supported): the farm already exposes records, a journal
 * with inbox/alerts/deadlines/notices, a chain map, settlement reconciliation
 * and a year-boundary carryover, but there is no single consequence record
 * that ties cause, basis, timeline, spread, recovery and settlement together,
 * and per-value basis chips are almost entirely missing.
 *
 * Results (prompt_results/consequences/cross-system/01-consequence-state-contract):
 * gates 9/10 pass (4 partial on F1; 7 and 8 pass with caveats); findings
 * 2 medium (F1, F2), 3 low (F3..F5).
 */
const prompt = loadPrompt('consequences/cross-system/01-consequence-state-contract.md');

/** The Farm Office's records directory. */
async function records(page: Page) {
  await startFarm(page);
  await openOffice(page, 'All records');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('textbox', { name: 'Search records' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every record names its cause, severity, affected ids, clock and basis.', async ({
    page,
  }) => {
    const office = await records(page);
    await office.locator('ul button').first().click();
    // A record opens, but as a generic field dump.
    await expect(office.getByRole('button', { name: 'Copy id' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the record page is a generic field dump of raw camelCase keys and values - no cause, severity, clock or basis summary sits on it; EntityRecordView has no per-field basis and the projection caps fields at 14',
    );
    await expect(office.getByText(/severity/i).first()).toBeVisible();
    await expect(office.getByText(/basis/i).first()).toBeVisible();
    await expect(office.getByText(/affected/i).first()).toBeVisible();
    await expect(office.getByText(/clock/i).first()).toBeVisible();
  });

  test('Persisted state, notices and advisory projections are visually distinct.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Basis chips already separate settled from not-published at KPI level.
    await expect(office.getByText('Settled').first()).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: basis chips exist only on desk KPI headers - the records directory is one undifferentiated list, so a persisted record, a notice and an advisory projection look alike',
    );
    await office.getByRole('button', { name: 'All records', exact: true }).click();
    await expect(
      office.getByText(/projection|advisory/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/^notice$/i).first()).toBeVisible();
  });

  test('A retried action shows an "already settled" receipt and never posts twice.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const first = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-retried-once' },
      ]);
      expect(first.ok).toBe(true);
      const afterFirst = await turnContext(request, sessionId);
      const replay = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-retried-once' },
      ]);
      expect(replay.ok, 'the replay returns the original outcome').toBe(true);
      const afterReplay = await turnContext(request, sessionId);
      expect(
        afterReplay.session.phase,
        'the replay did not advance the clock again',
      ).toBe(afterFirst.session.phase);
      // The same library probe: a reused id with different arguments is
      // refused rather than silently re-executed.
      await idempotencyConflict(page);
      test.fail(
        true,
        'gap: a retry shows dedupe words in the outcome strip but no "already settled on day N" receipt linking the original posting',
      );
      expect(JSON.stringify(replay)).toMatch(/already settled/i);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A record survives the year boundary and shows exactly what carried.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No carryover is reported yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: the first-year carryover section is empty and it flattens the carryover into generic rows, so no record page shows which consequence carried - gate 5 confirms the fields themselves persist',
    );
    await expect(office.getByText(/carried from year/i)).toBeVisible();
    await expect(office.getByText(/opening nav|closing nav/i).first()).toBeVisible();
  });

  test('No field displays a UI-invented number; unavailable values are stated honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Covenant headroom')).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
    await expect(
      office.getByText(/The lender slice publishes pledged lots and advance/),
    ).toBeVisible();
  });

  test('The same record id and value appear on every desk and in the cockpit.', async ({
    page,
  }) => {
    const office = await records(page);
    await office.locator('ul button').first().click();
    const id = (
      await office.locator('ul button span.font-mono').first().innerText()
    ).trim();
    expect(id.length).toBeGreaterThan(0);
    test.fail(
      true,
      `gap: the record id ${id} is not repeated with one value on another desk or in the cockpit - each desk reformats fields with its own fmt`,
    );
    await office.getByRole('button', { name: 'Money', exact: true }).click();
    await expect(office.getByText(id).first()).toBeVisible();
  });

  test('Recovery shows its cost, once-only stamp and residual damage.', async ({
    page,
  }) => {
    const office = await records(page);
    await office.locator('ul button').first().click();
    test.fail(
      true,
      'gap: no recovery card shows a quote, a once-only stamp and residual damage on the record - the chain break card publishes no quote or action; drying/treatment once-keys exist engine-side',
    );
    await expect(office.getByText(/once-only|residual/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears as a label; ids appear only in a title or a disclosure.', async ({
    page,
  }) => {
    await records(page);
    await plainLanguage(page);
  });

  test('Every number carries a unit and a basis chip (settled, estimate, not published); a count-up ends on the settled value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Settled').first()).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: basis chips cover desk KPIs only - record values carry no per-value basis, and no count-up ends on a settled value',
    );
    await expect(office.getByText('Estimate').first()).toBeVisible();
  });

  test('The recovery or retry ends in an in-dialog receipt, and a duplicate shows the original receipt without a second post.', async ({
    page,
  }) => {
    const office = await records(page);
    test.fail(
      true,
      'gap: no duplicate attempt shows an original receipt in the dialog; the API caches the replay silently and the outcome strip shows dedupe words only',
    );
    await expect(office.getByText(/already settled/i)).toBeVisible();
  });

  test('A disabled action states its reason in text, and a missing value is stated rather than shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Not published').first()).toBeVisible();
    await expect(office.getByText(/^0$/)).toHaveCount(0);
  });

  test('The record is keyboard-complete and readable at 360 px with no horizontal overflow; axe reports no serious or critical violations with the record open.', async ({
    page,
  }) => {
    const office = await records(page);
    await office.locator('ul button').first().click();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the behaviour: retry posts once, and basis changes when a value settles.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const first = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-basis-once' },
      ]);
      expect(first.ok).toBe(true);
      const afterFirst = await turnContext(request, sessionId);
      const replay = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-basis-once' },
      ]);
      expect(replay.ok).toBe(true);
      const afterReplay = await turnContext(request, sessionId);
      expect(afterReplay.session.phase, 'the replay posted nothing').toBe(
        afterFirst.session.phase,
      );
    } finally {
      await stopSession(request, sessionId);
    }
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Settled').first()).toBeVisible();
    test.fail(
      true,
      'gap: no surface shows a value moving from an estimate to a settled basis',
    );
    await expect(office.getByText('Estimate').first()).toBeVisible();
  });
});
