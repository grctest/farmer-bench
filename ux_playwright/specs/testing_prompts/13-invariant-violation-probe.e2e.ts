import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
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
 *
 * Results (prompt_results/testing-readiness/invariant-violation-probe):
 * partially functional; findings 0 critical, 1 high, 4 medium, 4 low - F-01 the
 * org-hierarchy invariant validates a healed view (high); F-02 ledger
 * accounts not reconciled to the journal, F-03 operating line and debt not
 * reconciled, F-04 work-order references and fields unvalidated, F-05
 * comparison-only range checks accept NaN/Infinity (medium); F-06 tautological
 * domain-capability guard, F-07 post-handler violation reported as
 * VALIDATION_ERROR, F-08 catalog reachability not checked per call, F-09
 * coverage validator does not cross-check mask/acres/zones (low).
 */
const prompt = loadPrompt('testing_prompts/13-invariant-violation-probe.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every refusal names the rule, the entity and the next valid action.', async ({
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
    // The refusal already names its code and states nothing changed.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(action.getByText(/Code: /)).toBeVisible();
    await expect(action.getByText(/Nothing has changed yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the refusal names the code but not the entity by name or the next valid action - the receipt offers only "Do another", with no Fix that opens the enabling tool',
    );
    await expect(action.getByText(/next step|what would make/i).first()).toBeVisible();
  });

  test('No refusal leaves a half-applied state change.', async ({ page }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      // The classic break: a purchase past the housing cap.
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 61 } },
      ]);
      expect(refused.ok, 'the over-capacity purchase is refused').toBe(false);
      expect(refused.code).toBe('HOUSING_CAP_EXCEEDED');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refusal applies no cash change',
      ).toBe(cashBefore);
      expect(
        after.context?.session.phase,
        'a refusal advances no phase',
      ).toBe(before.context?.session.phase);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The form keeps its input after a refusal.', async ({ page }) => {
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
    const target = action.getByLabel('Target');
    const kept = await target.textContent();
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(
      target,
      'the selected target survives the refusal',
    ).toContainText(kept ?? '');
  });

  test('Every guard that fires is attributed to one subsystem.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk already publishes guard state and enterprise coverage.
    await expect(office.getByText('Guard state').first()).toBeVisible();
    await expect(office.getByText('Enterprise coverage').first()).toBeVisible();
    test.fail(
      true,
      'gap: guard state lists only identical-failure locks and enterprise coverage answers "is this domain active"; foundation, scheduler, livestock and environment have no per-subsystem state row, and a refusal is not linked to the desk that fixes it',
    );
    await expect(office.getByText(/last checked/i).first()).toBeVisible();
    await expect(
      office.getByRole('link', { name: /fix at|open .* desk/i }).first(),
    ).toBeVisible();
  });

  test('A fallback (if used) is visible rather than silent.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    test.fail(
      true,
      'gap: a fallback or uncomputed value is not labelled on the integrity desk - the desk shows its rows but no "not available" state for a failed component',
    );
    await expect(office.getByText(/not available/i).first()).toBeVisible();
  });

  test('Money and units are never off by one or silently overflowed.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      // A refused over-capacity purchase must not mint or lose cash.
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 61 } },
      ]);
      expect(refused.ok).toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.finance?.cashCents ?? 0).toBe(cashBefore);
      // A rejected batch rolls its earlier call back.
      const batch = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(batch.ok, 'the batch with a bad call is not ok').toBe(false);
      const settled = await sessionDetail(page.request, sessionId);
      expect(
        settled.context?.finance?.cashCents ?? 0,
        'the rolled-back batch leaves cash exactly as it was',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The refusal card shows the same numbers the guard compared, and the form keeps every field for a retry.', async ({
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
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt truncates the money lines to four cents fields (action-dialog.tsx:905-910) and shows no measured-versus-limit pair, so the delta-zero claim is copy, not figures',
    );
    await expect(action.getByText(/measured/i).first()).toBeVisible();
    await expect(action.getByText(/limit/i).first()).toBeVisible();
    await expect(
      action.getByRole('button', { name: /^Retry$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or engine id appears on the integrity desk or refusal card; codes always sit beside a plain sentence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the journal links refusal receipts with kind:id chips (journal-panel.tsx:304-318) instead of the farm name of the entity',
    );
    await expect(office.getByText(/^[A-Z][A-Z0-9]+_[A-Z0-9_]+$/)).toHaveCount(0);
  });

  test('Every number is unit-labelled and bounded, and a value the guard could not compute reads "not available", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The ledger card publishes its money with units.
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-05 (Medium) - comparison-only range checks accept NaN/Infinity across many seams, and a value the guard could not compute is not rendered as "not available with the failed field"',
    );
    await expect(office.getByText(/not available/i).first()).toBeVisible();
  });

  test('Each attempt ends in an in-dialog receipt with a retry or fix action, and the state delta is visibly zero.', async ({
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
    // The receipt stays in the dialog and states that nothing changed.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(action.getByText(/Nothing has changed yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt offers "Do another" only - no Retry that resubmits the kept values and no Fix that opens the enabling tool, and the zero delta is copy rather than before/after totals',
    );
    await expect(action.getByRole('button', { name: /^Retry$/ })).toBeVisible();
    await expect(action.getByRole('button', { name: /^Fix$/ })).toBeVisible();
  });

  test('At 360 px the refusal card has no horizontal overflow, and axe reports no serious or critical violations with it open.', async ({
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
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the refusal card is not axe-clean - the app surface has serious colour-contrast violations',
    );
    await axeClean(page, { dialog: true });
  });
});
