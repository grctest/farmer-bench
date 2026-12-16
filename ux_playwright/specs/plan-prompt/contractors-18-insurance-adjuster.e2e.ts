import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Insurance adjuster - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Records -> Insurance office; policy cards
 * (crop and non-crop); coverage calendar; disaster banner "Report loss - 2
 * days left"; claim tracker; prevented-planting picker; appeal evidence
 * composer; settlement card.
 *
 * Analysis (Partially supported): the claims engine is complete - 72-hour
 * notice, 7-day adjuster hold, prevented planting, a 60-day appeal with four
 * outcomes and non-crop policies - and the dashboard offers a guided claim
 * wizard, a policies table and disaster deadline rows, but the three clocks,
 * the claim tracker, the prevented-planting picker, the appeal composer and
 * the settlement card are all missing, so the claim timeline never becomes a
 * story the player can follow.
 *
 * Results (prompt_results/entity-readiness/contractors/insurance-adjuster):
 * partially functional; findings 1 high, 4 medium, 3 low - indemnity averages
 * yield over all planted acres, insured or not (INS-01), denial is written only
 * at day-365 settlement while the 60-day appeal runs from the loss day
 * (INS-02), enrollment (day 74) contradicts the day-15 sales-closing filing
 * (INS-03), a total loss with no stand settles as fraud-zero (INS-04) and the
 * 7-day hold can expire after day 365 (INS-05).
 */
const prompt = loadPrompt('plan-prompt/contractors-18-insurance-adjuster.md');

/** The Money desk, which carries the policies table and claim wizard. */
async function moneyDesk(page: Page) {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Policies')).toBeVisible();
  return office;
}

/** The Money desk with the guided claim wizard open. */
async function claimWizard(page: Page) {
  const office = await moneyDesk(page);
  await office.getByRole('button', { name: 'Guided claim' }).click();
  await expect(
    office.getByRole('region', { name: 'Insurance claim' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can enroll before the deadline and file a loss within 72 hours without reading a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    // A guided path to the claim form exists, in plain words.
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText(
      'Policy',
    );
    test.fail(
      true,
      'gap: the wizard shows no hours left and no deadline date, so the 72-hour notice window (CROP_CLAIM_NOTICE_DAYS = 3) cannot be met deliberately; the policy step does not name the sales-closing deadline either, and INS-03 leaves enrollment open to day 74 while the coverage-voiding sales-closing filing is due day 15',
    );
    await expect(office.getByText(/72 hours|hours left/i).first()).toBeVisible();
  });

  test('The notice, hold and appeal clocks are visible at every step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toBeVisible();
    test.fail(
      true,
      'gap: no clock is rendered - the 72-hour notice, 7-day adjuster hold (CROP_ADJUSTER_HOLD_DAYS) and 60-day appeal window (windowStarts: loss_day) appear only in engine messages, never in the wizard or tracker; INS-02 writes the denial only at day-365 settlement so the appeal can be late by construction',
    );
    await expect(office.getByText(/adjuster hold/i)).toBeVisible();
    await expect(office.getByText(/appeal window/i)).toBeVisible();
  });

  test('A late notice is labelled honestly, with any remaining options.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Guided claim')).toBeVisible();
    test.fail(
      true,
      'gap: there is no late-notice sentence or remaining-options path; a late claim only surfaces a raw result code after submission (INSURANCE_CLAIM_LATE from the tool, INSURANCE_CLAIM_BLOCKED with reason late_notice at settlement - INS-06 names the same condition two ways)',
    );
    await expect(office.getByText(/late notice/i).first()).toBeVisible();
    await expect(office.getByText(/remaining options|can still/i)).toBeVisible();
  });

  test('Prevented planting accepts only eligible events and explains the rest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: claim_prevented_planting is a raw form; the seven PREVENTED_PLANTING_EVENT_IDS are not surfaced and ineligible events are only rejected on submit (UNLINKED_EVENT), with no note on final-planting or Dec-10 gates or the cumulative acre cap',
    );
    await expect(office.getByText(/prevented planting/i).first()).toBeVisible();
    await expect(office.getByText(/eligible/i).first()).toBeVisible();
  });

  test('The four appeal outcomes are distinguishable, and evidence can change the result.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: the appeal is a raw form with free-text evidence and the four outcomes (accepted / late / insufficient_evidence / not_denied) are never distinguished or explained; evidence is actually state-derived from filed claim documents (claimDocumentsFiledForCrop), not the free text',
    );
    await expect(office.getByText(/insufficient evidence/i)).toBeVisible();
    await expect(office.getByText(/accepted/i).first()).toBeVisible();
  });

  test('Indemnity posts once to cash and NAV, with the premium line visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    test.fail(
      true,
      'gap: there is no settlement card - indemnity is a muted estimate line only, with no posted amount, no NAV note and no reconciliation against the premium. Settlement posts once under settledYear/settledCents, but INS-01 measures the shortfall on a yield averaged over uninsured acres and multiplies it by insuredAcres',
    );
    // The premium is a real column when any policy row exists.
    await expect(office.getByRole('columnheader', { name: 'Premium' })).toBeVisible();
    await expect(office.getByText(/settled indemnity/i)).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
  });

  test('A blocked claim names the reason and the fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: a blocked claim only shows the generic INSURANCE_CLAIM_BLOCKED line; there is no per-reason copy (no policy, lapsed, not covered, late_notice, adjuster_hold) and no fix. INS-04 also settles a total loss with no stand and no harvest record as INSURANCE_FRAUD ("No acres planted") with no appealable denial.',
    );
    await expect(office.getByText(/claim blocked/i)).toBeVisible();
    await expect(office.getByText(/fix|next step/i).first()).toBeVisible();
  });

  test('The claim remains inspectable after settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    test.fail(
      true,
      'gap: the policy row has only a claim-status badge - no claim id, hold day, appeal deadline or outcome history, and nothing to inspect after settlement (settledYear/settledCents are persisted but never rendered)',
    );
    // A claim status is at least a column on the policy row when one exists.
    await expect(office.getByRole('columnheader', { name: 'Claim' })).toBeVisible();
    await expect(office.getByText(/outcome/i).first()).toBeVisible();
  });

  test('No raw tool name, status code or JSON appears on the office; a late claim and a blocked claim are shown as plain sentences.', async ({
    page,
  }) => {
    await startFarm(page);
    await moneyDesk(page);
    test.fail(
      true,
      'gap: late and blocked claims have no plain sentences - the status badge prints the raw claim-status value and the blocked line is generic',
    );
    await plainLanguage(page);
    await expect(page.getByText(/late notice/i).first()).toBeVisible();
    await expect(page.getByText(/claim blocked/i)).toBeVisible();
  });

  test('The loss report form uses pickers for field, crop and event, and the event list offers only covered types with the rest explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    await office.getByRole('button', { name: 'Review' }).click();
    // The incident step offers cause chips and acres.
    await expect(
      office.getByRole('button', { name: 'Hail', exact: true }),
    ).toBeVisible();
    await expect(office.getByLabel('Acres')).toBeVisible();
    test.fail(
      true,
      "gap: the form has no field or crop picker, and its cause chips are a frontend-invented list (Hail, Frost, Drought...) that is not carried into the prefill and does not reflect the policy's covered event types or explain the rest - the incident choice silently evaporates",
    );
    await expect(office.getByRole('combobox', { name: /event/i })).toBeVisible();
    await expect(office.getByText(/covered events?/i)).toBeVisible();
  });

  test('The estimated loss is labelled as an estimate with a dollar unit, and the settled indemnity is shown separately.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    await office.getByRole('button', { name: 'Review' }).click();
    await office.getByRole('button', { name: 'Review' }).click();
    test.fail(
      true,
      'gap: the settled indemnity is never shown beside the estimate - there is no decision or settlement surface, and the estimate hint "your estimate - the adjuster revises it" is missing',
    );
    // The review step labels the indemnity as an estimate when a policy exists.
    await expect(office.getByText(/Indemnity/)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/settled indemnity/i)).toBeVisible();
  });

  test('Filing ends in an in-dialog receipt showing hours left, decision day and appeal deadline before the dialog closes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toBeVisible();
    test.fail(
      true,
      'gap: filing ends in the generic action receipt; it carries no hours left, adjuster decision day or appeal deadline, and offers no "View claim". INS-05 adds that a claim reported after day 358 has a hold that cannot clear before the day-365 settlement',
    );
    await expect(office.getByText(/decision day/i)).toBeVisible();
    await expect(office.getByText(/appeal deadline/i)).toBeVisible();
  });

  test('A 360 px render of the tracker has no horizontal overflow, and axe reports no serious or critical violations with the report form open.', async ({
    page,
  }) => {
    await startFarm(page);
    await claimWizard(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no claim tracker to render at 360 px; only the open claim wizard could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /claim tracker/i }),
    ).toBeVisible();
  });
});
