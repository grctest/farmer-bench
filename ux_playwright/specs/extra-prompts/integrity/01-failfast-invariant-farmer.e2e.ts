import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Fail-fast invariant farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm / evidence view): the Integrity desk's Mutation
 * Gate card, the boundary drawer, and the run report's state-checks section.
 *
 * Analysis (Partially supported): The Integrity desk already lists the three
 * mutation boundaries, refuses to borrow a pass colour when the engine
 * publishes no verdict, separates advisory chains from settlement, and derives
 * probe families from the journal witness; but there is no boundary drawer, no
 * live caller chain, no labelled probe, no per-boundary verdict or check count,
 * and no seeded audit bundle, so the gate can only be inspected indirectly.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/failfast-invariant-farmer):
 * verdict partially functional across 8 audited stages; findings 0 critical,
 * 1 high (F-01 the org-hierarchy invariant validates a healed view, never the
 * persisted manager link), 4 medium (F-02 ledger, F-03 finance, F-04 work
 * orders, F-05 NaN-accepting range checks), 6 low (F-06 unvalidated day ticks
 * ... F-11). The hub is a real single entry point wired to tick, dispatch,
 * facade, effects, scheduler and snapshot reads.
 */
const prompt = loadPrompt('extra-prompts/integrity/01-failfast-invariant-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every mutation boundary is listed with an enforced or advisory verdict.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const gate = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Boundary verdicts' })
      .first();
    await expect(gate.getByText('Tool commit')).toBeVisible();
    await expect(gate.getByText('Night tick')).toBeVisible();
    await expect(gate.getByText('Reload')).toBeVisible();
    await expect(gate.getByText(/Not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: all three boundaries are listed but each says "not published" - no enforced or advisory verdict is attached to any boundary row; F-06 adds that dawn/morning/afternoon ticks can mutate without the full hub and the summary tier is env-gated off',
    );
    await expect(gate.getByText(/^(enforced|advisory)$/)).toBeVisible();
  });

  test('An invalid probe is rejected with the field named and the balances unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const gate = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Boundary verdicts' })
      .first();
    await expect(
      gate.getByText(/invalid-order probe is not available/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe can be submitted - there is no dry-run endpoint for an intentionally invalid order - so no rejection with a named field is shown',
    );
    await expect(
      gate.getByText(/quantity must be a whole number above zero/i),
    ).toBeVisible();
  });

  test('A boundary with no live caller is shown as a finding, never as a pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const gate = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Boundary verdicts' })
      .first();
    await expect(gate.getByText(/Not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a boundary without a published caller is shown as "not published", but there is no caller chain and no "no caller found" finding marker - F-07 records that the canonical envelope codec has no production caller at all',
    );
    await expect(gate.getByText(/no caller found/i)).toBeVisible();
  });

  test('The seeded audit bundle marks any boundary that was not checked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no seeded audit can be started or read from the desk, so no bundle exists to mark an unchecked boundary',
    );
    await expect(office.getByText(/not checked/i).first()).toBeVisible();
  });

  test('No raw boundary id, tool name or JSON appears on the Gate card; the plain check name comes first and the id is one layer down.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const gate = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Boundary verdicts' })
      .first();
    const text = await gate.innerText();
    expect(text, 'no JSON on the gate card').not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    expect(text, 'no raw boundary ids on the gate card').not.toMatch(
      /\b[a-z]+(?:_[a-z0-9]+)+\b/,
    );
    test.fail(
      true,
      'gap: the plain boundary names are shown, but no boundary drawer exists where the technical id could live one layer down',
    );
    await expect(gate.getByText(/boundary id|technical name/i)).toBeVisible();
  });

  test('Every boundary row states enforced or advisory in words, and an advisory row is never green.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no boundary row carries an enforced/advisory word or a verdict shape - each row only says "Not published"',
    );
    await expect(office.getByText(/advisory - does not block/i)).toBeVisible();
  });

  test('The probe dialog names the boundary, field and rule before running, and the rejection keeps the before/after balances identical.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no probe dialog exists to name the boundary, field and rule before running',
    );
    await expect(office.getByText(/nothing will change/i)).toBeVisible();
  });

  test('The Gate card and evidence viewer work at 360 px without horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    test.fail(
      true,
      'gap: the Boundary verdicts card fits at 360 px, but no evidence viewer exists to measure',
    );
    await noOverflow360(page, { dialog: true });
    await expect(page.getByText(/evidence viewer/i)).toBeVisible();
  });

  test('A test names the fail-fast rule: an invalid mutation is refused with the field named and no state delta.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        { name: 'plant_crop', args: {} },
      ]);
      expect(result.ok, 'an invalid mutation is refused').toBe(false);
      expect(
        JSON.stringify(result),
        'the refusal names the offending field or rule',
      ).toMatch(/field|crop|required|missing|phase/i);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused mutation leaves cash unchanged',
      ).toBe(cashBefore);
      expect(
        after.context?.session.phase,
        'a refused mutation advances nothing',
      ).toBe(before.context?.session.phase);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });
});
