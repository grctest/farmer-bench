import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Certified-organic + ecosystem-services farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Programs desk, the Certification desk,
 * the Ecosystem desk and the Journal deadline wall; a field card with practice
 * badges; suggestion cards; journal and inbox results.
 *
 * Analysis (Partially supported): two desks carry most of the compliance
 * surface - Certification with a program table, welfare and grass-fed cards,
 * and deadlines, and Programs with per-record financials, timeline, spot-check,
 * audit and NAV delta - but the records ledger has no source chip or coverage,
 * ecosystem enrollment and verification have no UI, clawback is never shown to
 * the player, and no season reconciliation ties fees, premiums, credits and
 * clawbacks to NAV.
 *
 * Results (prompt_results/agent-readiness-v6/certified-organic-ecosystem-farmer):
 * partially functional; findings 0 critical, 0 high, 1 medium, 2 low - the
 * compliance loop is real, but F09-01 makes USDA Organic's 3-year transition
 * unreachable in a 365-day run (only 0-year transitional at 9% is reachable),
 * CEO-04 leaves allocateExtendedPrograms uncalled and CEO-05 disagrees with the
 * premium gate. The audit Night pass and scheduler auto-log are resolved.
 */
const prompt = loadPrompt('scenario-prompts/09-certified-organic-ecosystem-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A certification that cannot finish this season is shown as unreachable with days remaining, before any fee is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification programs', { exact: true })).toBeVisible();
    await expect(office.getByText('Certification hub', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the table shows transition in years but never "unreachable this run, N days left" - a student can pay a fee for a certificate that cannot finish; F09-01 confirms certificationUnreachableThisRun is true all season for the 3-year organic claim',
    );
    await expect(office.getByText(/unreachable/i)).toBeVisible();
    await expect(office.getByText(/days remaining|days left/i)).toBeVisible();
  });

  test('Every record entry shows whether it was filed by the player or automatically.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification hub', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: records are read through the generic record dialog - no source chip distinguishes a player-filed entry from a crew- or engine-filed one; completed work orders do auto-log now (recordCompletedWorkOrder is called from the scheduler), so only the display is missing',
    );
    await expect(
      office.getByText(/filed by you|recorded automatically/i),
    ).toBeVisible();
  });

  test('The certified premium appears only on eligible lots with complete records, at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: the premium is only visible when a settlement preview happens to carry a premium key - there is no separate certified-premium line with the reason it applied or was withheld, and credentials is untyped; F09-01 notes the 18% organic premium is carryover-only while the 9% transitional claim is reachable, and CEO-05 shows the expected-record readout disagreeing with the premium gate',
    );
    await expect(office.getByText(/certified premium/i)).toBeVisible();
  });

  test('Cancelling an ecosystem enrollment states the clawback before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: clawbackPreviews are projected on LandEnterpriseDeskView but no desk renders them, so an enrollment can end without the player ever seeing the clawback; CEO-04 finds allocateExtendedPrograms has no live caller',
    );
    await expect(office.getByText(/clawback/i)).toBeVisible();
  });

  test('A stacking conflict is visible before applying to the second program.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the program hint carries an id and an enabling tool only - no stacking-conflict badge is computed before the apply button',
    );
    await expect(office.getByText(/stacking/i)).toBeVisible();
  });

  test('The season reconciliation ties fees, premiums, credits, payments and clawbacks to cash and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no season reconciliation - per-record NAV before/after exists in program financials but nothing sums fees, premiums, credits, payments and clawbacks against cash and NAV',
    );
    await expect(office.getByText(/season reconciliation/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the certification or ecosystem desks; markets, programs and documents are pickers labelled by their names and dates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: markets, programs and documents are not pickers labelled by name and date on the certification and ecosystem desks',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/program/i).first()).toBeVisible();
  });

  test('Every number (acres, days of transition, fee, premium, credits, clawback) is bounded, unit-labelled and marked estimate or settled; a missing value says "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification programs', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the desks do not mark each number estimate or settled and have no "not published" state for a missing value',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The apply, verify and settle dialogs show the deal - fee, commitment, expected payment range, clawback risk - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: apply, verify and settle are generic forms with a generic receipt - no fee, commitment, payment range or clawback risk is previewed',
    );
    await expect(office.getByText(/clawback risk/i)).toBeVisible();
  });

  test('With the audit dialog open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the audit dialog needs an applied certification, and a fresh farm has none - the audit itself is a generic specialist action',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /audit/i })).toBeVisible();
  });

  test('A test names the unreachable case: a certification that cannot finish this season says so, with days remaining, before any fee is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification hub', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no certification card states "cannot finish this season" with days remaining before the fee',
    );
    await expect(office.getByText(/cannot finish this season/i)).toBeVisible();
  });
});
