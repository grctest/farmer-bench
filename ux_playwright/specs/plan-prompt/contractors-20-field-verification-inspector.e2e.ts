import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Field verification inspector - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Work-order card -> "Verify work";
 * verification checklist; result report with issue list and rework plan;
 * rework tracker; clean-audit credit card; ecosystem-credit claim panel.
 *
 * Analysis (Partially supported): the Contractors desk now projects
 * verification outcomes (pass/issue/pending, source, rework hours, day),
 * lists the check kinds as plain words, prefills only declared ids, and
 * honestly names the tools that own unpublished data - but the gate readings,
 * PASS/ISSUE receipt, rework tracker, $50 credit card and ecosystem-credit
 * panel are still absent, and the panel's two tool buttons are disabled in
 * the only desk that renders it.
 *
 * Results (prompt_results/entity-readiness/contractors/field-verification-inspector):
 * partially functional; findings 2 high, 1 medium, 4 low - calibration_check
 * can never detect an overdue calibration (VER-01), an ISSUE_FOUND can never be
 * cleared in-year because no writer sets reworkComplete (VER-02) and
 * idempotency is per-day so repeats re-price the same issue (VER-03).
 */
const prompt = loadPrompt('plan-prompt/contractors-20-field-verification-inspector.md');

/** The Contractors desk, which renders the Field verification panel. */
async function contractorsDesk(page: Page) {
  await openOffice(page, 'Contractors');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field verification' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can verify a finished job and understand each of the eight check kinds.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    // The panel publishes an outcome count before anything is run.
    await expect(office.getByText(/^Pass \d+/)).toBeVisible();
    await expect(office.getByText(/^Issue \d+/)).toBeVisible();
    await expect(office.getByText(/^Pending \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: check kinds are flat chips with no icon or purpose line, and both tool buttons ("Verify field", "Verification status") render disabled in the only desk that renders the panel. VER-01 adds that calibration_check, one of the eight advertised kinds, can never detect an overdue calibration (calibrationKindForCheck returns null)',
    );
    await expect(office.getByRole('radio', { name: /Dig/ })).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Verify field' }),
    ).toBeEnabled();
  });

  test('Readiness gates are shown before running, and failing them produces a specific message.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    // The panel is honest that gates are unpublished before the run.
    await expect(
      office.getByText(/Gate readiness .* is not published here/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no gate readings are shown before running - condition (min 50), dig skill (floor 0.5) and bin moisture (limit 15%) are only checked engine-side, so the wet-field lesson cannot happen before spending effort',
    );
    await expect(office.getByText(/Condition \d+ \/ \d+/)).toBeVisible();
    await expect(
      office.getByText(/Field condition is \d+ \(minimum \d+\)/),
    ).toBeVisible();
  });

  test('An issue shows rework hours and clears only after a later clean record.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    // No outcome is recorded yet, and the panel says so instead of pretending.
    await expect(
      office.getByText('No verification outcomes recorded yet.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no rework tracker and no re-verify path; reworkComplete only changes a label, so an issue cannot be seen to clear against a later clean record. VER-02: the clearing condition exists but no source writer ever sets reworkComplete, so one ISSUE_FOUND blocks auditReady for the rest of the year; VER-05: rework hours are a flat 1 for any issue',
    );
    await expect(office.getByText(/hours remaining/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Re-verify/ }),
    ).toBeVisible();
  });

  test('The $50 credit is unavailable until every gate is clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(
      office.getByText(/Clean-audit credit and missing records are not published here/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the clean-audit credit card does not exist - auditReady, the $50 (CLEAN_AUDIT_CREDIT_CENTS = 5,000c) and the unmet prerequisites (no_verification, outstanding_issues, missing_records, operations_log_coverage, chain_duties) are never shown as gates',
    );
    await expect(office.getByText(/\$50/)).toBeVisible();
    await expect(office.getByText(/gate/i).first()).toBeVisible();
  });

  test('Ecosystem credits are refused without operations-log evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: verify_ecosystem_credits has no panel, picker or attach step in the dashboard, so a claim without evidence is never refused with copy. The engine gate is real: ecosystemEvidenceValid requires agent-filed operations-log evidence naming the inspected field and matching the practice',
    );
    await expect(
      office.getByText(/Attach the operations log for this work first\./),
    ).toBeVisible();
  });

  test('The result and any credit appear in the journal and can be inspected later.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(office.getByText(/^Pass \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no verification entry reaches the journal and the inbox alert only tells the player to call get_verification_status',
    );
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal turns/ }).getByText(/verif/i),
    ).toBeVisible();
  });

  test('Repeated checks do not stack credits.', async ({ page }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(office.getByText(/^Pending \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the repeat-check state does not exist in the UI - only the yearly settlement guard exists in the engine, and nothing announces "already verified today". VER-03: idempotency keys on (year, day), so a later-day repeat re-prices the same issue (feed 1,500c, calibration 5,000c, 5% bin spoilage); VER-04: the credit settles once per run, not per year',
    );
    await expect(office.getByText(/already verified/i)).toBeVisible();
  });

  test('No check changes crop or livestock state directly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    const panel = office
      .getByRole('heading', { name: 'Field verification' })
      .locator('..');
    // Verification is a read-only audit surface: no crop or herd inputs.
    await expect(panel.getByRole('spinbutton')).toHaveCount(0);
    await expect(panel.getByRole('textbox')).toHaveCount(0);
    await expect(panel.getByRole('combobox')).toHaveCount(0);
  });

  test('No raw tool name, check-kind id or JSON appears on the checklist; check kinds read as plain names.', async ({
    page,
  }) => {
    await startFarm(page);
    await contractorsDesk(page);
    test.fail(
      true,
      'gap: the not-published lines print verify_field and get_verification_status, and each check-kind chip carries the raw engine id in its title attribute (e.g. title="dig")',
    );
    await plainLanguage(page);
    await expect(page.locator('[title="dig"]')).toHaveCount(0);
  });

  test('Gate chips show each measured value against its threshold with a status word, before a check runs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(office.getByText(/Gate readiness/)).toBeVisible();
    test.fail(
      true,
      'gap: no gate chips are rendered - the panel only says gates are checked at run time, with no value, threshold or ready/attention word',
    );
    await expect(office.getByText(/Condition \d+ \/ \d+ · (ready|needs attention)/)).toBeVisible();
  });

  test('A check ends in an in-dialog result with the per-check table and rework hours, not a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(office.getByText(/^Issue \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the history list is cumulative, not the outcome of the check just run; there is no PASS/ISSUE headline, per-check table, affected area or priced effect',
    );
    await expect(office.getByRole('table')).toBeVisible();
    await expect(office.getByText(/rework \d+ h/)).toBeVisible();
  });

  test('The $50 credit stays unavailable with the blocking gate named until every gate is clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorsDesk(page);
    await expect(office.getByText(/^Pass \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no credit card, so no greyed $50 and no blocking gate is named beneath it; with VER-02 an open ISSUE can never be cleared, so the credit is unreachable even after the rework',
    );
    await expect(office.getByText(/blocking gate/i)).toBeVisible();
  });

  test('A 360 px render of the result card has no horizontal overflow, and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await contractorsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no result card to render at 360 px; only the open Contractors desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/ISSUE FOUND|PASS/),
    ).toBeVisible();
  });
});
