import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  cashBalances,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Invariant-violation probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk (state health summary,
 * refusal log), the action dialog's refusal state, the journal, and the day
 * recap when a tick guard fires.
 *
 * Analysis (Partially supported): the Integrity desk already catalogues six
 * probe families from real journal witnesses, summarizes dispatcher guard
 * locks, reconciles NAV, collateral, insurance and futures rows, and pins
 * findings with acknowledge/report; but there is no per-subsystem integrity
 * summary, the dry-run probe is permanently "not published", boundary verdicts
 * are explicitly absent, and a refusal still arrives as an outcome banner
 * rather than a card that shows the numbers the guard compared.
 */
const prompt = loadPrompt('testing_prompts/13-invariant-violation-probe.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every refusal names the rule, the entity and the next valid action.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      expect(result.ok, 'an impossible field is refused').toBe(false);
      expect(result.code.length, 'the refusal carries a code').toBeGreaterThan(0);
      expect(
        result.results[0]?.message ?? '',
        'the refusal explains itself',
      ).not.toEqual('');
      test.fail(
        true,
        'gap: the refusal message names the rule but not the entity in farm words and not a next valid action the player can take',
      );
      expect(JSON.stringify(result)).toMatch(/next valid action/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('No refusal leaves a half-applied state change.', async ({ page }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      expect(result.ok).toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.session.day).toBe(before.context?.session.day);
      expect(after.context?.session.phase).toBe(before.context?.session.phase);
      expect(after.context?.finance?.cashCents).toBe(
        before.context?.finance?.cashCents,
      );
      expect(after.context?.records?.length ?? 0).toBe(
        before.context?.records?.length ?? 0,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The form keeps its input after a refusal.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no guided form produces a refusal and re-renders its fields, so input retention cannot be observed',
    );
    await expect(office.getByText(/kept your values|retry/i)).toBeVisible();
  });

  test('Every guard that fires is attributed to one subsystem.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: only dispatcher guard locks are projected - foundation, scheduler, livestock and environment have no row at all, and a refusal names no subsystem',
    );
    await expect(
      office.getByText(/attributed to (the )?(scheduler|ledger|livestock|environment)/i).first(),
    ).toBeVisible();
  });

  test('A fallback (if used) is visible rather than silent.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no surface reports whether a fallback was used for a guard or a readout',
    );
    await expect(office.getByText(/fallback/i).first()).toBeVisible();
  });

  test('Money and units are never off by one or silently overflowed.', async ({
    page,
  }) => {
    await startFarm(page);
    // One call, and the cash delta equals the posted cents exactly.
    await cashBalances(page, { call: { name: 'end_phase' } });
  });

  test('The refusal card shows the same numbers the guard compared, and the form keeps every field for a retry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      "gap: a refusal is an outcome banner, not a card - it never shows the guard's measured-versus-limit pairs, and no form is kept for a retry",
    );
    await expect(office.getByText(/numbers the guard compared/i)).toBeVisible();
  });

  test('No raw tool name, JSON or engine id appears on the integrity desk or refusal card; codes always sit beside a plain sentence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    await expect(office.getByText(/Not published - /).first()).toBeVisible();
  });

  test('Every number is unit-labelled and bounded, and a value the guard could not compute reads "not available", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: uncomputed guard values are not labelled "not available" with the field that failed',
    );
    await expect(office.getByText(/not available.*field/i).first()).toBeVisible();
  });

  test('Each attempt ends in an in-dialog receipt with a retry or fix action, and the state delta is visibly zero.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: { field_id: 'ux-no-such-field' } },
      ]);
      const after = await turnContext(page.request, sessionId);
      expect(after.session.day).toBe(before.session.day);
      expect(after.session.phase).toBe(before.session.phase);
      test.fail(
        true,
        'gap: the receipt offers only "Do another" and caps money lines at four - there is no Retry that resubmits the kept values and no Fix that opens the enabling tool',
      );
      expect(after as unknown as Record<string, unknown>).toHaveProperty(
        'receipt',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('At 360 px the refusal card has no horizontal overflow, and axe reports no serious or critical violations with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
