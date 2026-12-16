import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Certification auditor - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Records -> Certification office; six
 * program cards; transition timeline; records binder; audit notice banner;
 * audit result card; suspension banner with "Reinstate"; certified-sale badge
 * at market outlets.
 *
 * Analysis (Partially supported): the engine already seeds unannounced audits,
 * tracks multi-year transitions, suspends on failure and prices
 * reinstatement, and the Certification desk compares all six programs with
 * premium, fee, audit chance and transition years, but there is no audit
 * notice, no suspension or reinstatement surface, no grouped records binder
 * with a readiness score and no certified-premium badge at the outlet, so the
 * "records survive an inspection" story is never played.
 *
 * Results (prompt_results/entity-readiness/contractors/certification-auditor):
 * partially functional; findings 1 high, 2 medium, 5 low - duplicate records
 * satisfy completeness and evade the audit (CERT-01), the audit-schedule
 * readout overstates the once-per-year Night audit (CERT-02) and the local_csa
 * outlet flag reaches only one sale path (CERT-03).
 */
const prompt = loadPrompt('plan-prompt/contractors-19-certification-auditor.md');

/** The Certification desk inside the Farm office. */
async function certificationDesk(page: Page) {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Certification hub')).toBeVisible();
  return office;
}

/** The desk with the guided application wizard open. */
async function applicationWizard(page: Page) {
  const office = await certificationDesk(page);
  await office.getByRole('button', { name: 'Guided application' }).click();
  await expect(
    office.getByRole('region', { name: 'Program application' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare programs and explain why one takes longer but pays more.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    // The desk is honest when no program is enrolled yet.
    await expect(office.getByText('Certification programs')).toBeVisible();
    await expect(
      office.getByText('No certification programs published for this session.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with nothing enrolled there is no comparison table, and even when there is, it lists premium, fee, records, audit chance and transition without the trade-off sentence explaining why Organic takes three years while Local CSA takes none; CERT-06 adds that the prompt states welfare/grass-fed/pollinator transitions of 1/1/2 years while the catalog (the authority) says 0 for all three',
    );
    await expect(office.getByRole('columnheader', { name: 'Premium' })).toBeVisible();
    await expect(office.getByText(/takes \d+ years?/i).first()).toBeVisible();
  });

  test('Enrolling posts the per-acre cost once and starts a visible transition.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await applicationWizard(page);
    // The wizard has the three steps, in order.
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText(
      'Program',
    );
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText(
      'Acres',
    );
    test.fail(
      true,
      'gap: no transition timeline is rendered - the program card can show a "N yr transition" badge at most, with no year markers, no "Year 2 of 3" and no next milestone. The engine sets the transition end to start + transition_years x 365 and asks CONFIRM_REQUIRED when it cannot finish inside the run; the fee is integer cents (per-acre x acres) debited once',
    );
    await expect(office.getByText(/Year \d of \d/)).toBeVisible();
  });

  test('There is no bookable inspector, and the UI explains seeded audits honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    // Nothing offers to book an inspection - the promise holds today.
    await expect(
      office.getByRole('button', { name: /hire inspector|book inspection/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: audits are seeded by the Night pass, but no UI sentence says they are random and unannounced; a student may hunt for an inspector button that does not exist (CERT-05: no hire_inspector tool exists by design). CERT-02 adds that the published audit schedule lists every per-day draw (~91 days at 25%) although the Night audit runs once per application-year',
    );
    await expect(
      office.getByText(/audits are (random|scheduled at random)|random, not bookable/i),
    ).toBeVisible();
  });

  test('An incomplete record visibly fails an audit with the exact gap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText(/^Records: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit notice, result card or readiness score - a missing record only shows as a count on a selected record, never as the exact gap that failed an audit. CERT-01 makes it worse: the same completed work logged twice counts as two records, so a duplicate-filled application reads complete and is never drawn by the audit',
    );
    await expect(office.getByText(/audit result/i)).toBeVisible();
    await expect(office.getByText(/missing record/i)).toBeVisible();
  });

  test('A false premium claim leads to suspension, not silent cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText(/^Certifications: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: a sale with an invalid certificate carries certificationPremiumPct, certificationFraudCaught and premiumWithheldReason fields that no outlet renders, and there is no suspension banner (suspension lasts 365 days by default); CERT-03 adds that the local_csa outlet flag is forwarded by only one of six sale paths',
    );
    await expect(office.getByText(/suspended/i).first()).toBeVisible();
  });

  test('Reinstatement is possible through a clear fix-and-explain flow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: reinstate_certification is a specialist tool with no curated action, no reason display and no fix-and-explain dialog. It requires a suspended status (VALIDATION_ERROR otherwise) and cash for the fee (INSUFFICIENT_FUNDS), and CERT-08 says it sets lastAuditPassed true while records may still be incomplete',
    );
    await expect(office.getByRole('button', { name: 'Reinstate' })).toBeVisible();
    await expect(office.getByText(/what will be checked/i)).toBeVisible();
  });

  test('A certified sale pays the premium only with a valid certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText('Related deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: no outlet shows base price and certified premium separately, so a certified sale and a withheld premium look the same; the engine applies the best premium as a multiplier (never a sum) only to active certified applications with complete records',
    );
    await expect(office.getByText(/certified premium/i)).toBeVisible();
  });

  test('Transition memory persists across years for long programs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText(/^Premiums tracked: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the transition is a badge at most, with no persisted multi-year strip or "Year N of M" memory on the desk (startedAt/certifiedAt persist across years, and a multi-year program cannot certify inside one 365-day run)',
    );
    await expect(office.getByText(/Year \d of \d/)).toBeVisible();
  });

  test('No raw tool name, program id or JSON appears on the office; programs and records have human names.', async ({
    page,
  }) => {
    await startFarm(page);
    await certificationDesk(page);
    test.fail(
      true,
      'gap: the selected-record panel prints raw field labels with a "Copy id" button, and the records list uses record ids as its primary label',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('button', { name: /Copy id/ }),
    ).toHaveCount(0);
  });

  test('The enroll form picks a named program and bounds acres, showing the per-acre cost x acres before payment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await applicationWizard(page);
    await expect(office.getByText(/Pick the program, certification or contract/)).toBeVisible();
    test.fail(
      true,
      'gap: the program picker lists record ids first, the acres input has min 0 but no upper bound or eligible-acres default, and the preview shows no per-acre cost x acres total (the engine does bound acres by the farm total and charges integer cents per acre)',
    );
    const acres = office.getByRole('spinbutton', { name: 'Application acres' });
    await expect(acres).toHaveAttribute('max', /\d+/);
    await expect(office.getByText(/per acre/i).first()).toBeVisible();
  });

  test('Percentages are always labelled "premium" or "audit chance", and money always carries a unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText(/^Premiums tracked: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: with no enrolled program the desk shows no premium percentage and no money row, so neither a labelled % nor a dollar unit can be verified',
    );
    await expect(office.getByRole('columnheader', { name: 'Premium' })).toBeVisible();
  });

  test('The audit result card shows the exact record gap and the readiness score it was checked against.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(office.getByText(/^Audits due: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit result card, no readiness score and no exact record gap - only per-record counts on the selected record.',
    );
    await expect(office.getByText(/readiness \d+/i)).toBeVisible();
    await expect(office.getByText(/exact record|record gap/i)).toBeVisible();
  });

  test('A 360 px render of the office has no horizontal overflow, and axe reports no serious or critical violations with the enroll dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await applicationWizard(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the enroll dialog is only the guided wizard step, not the promised enroll dialog with a per-acre total; it was checked for overflow and axe as it stands',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/per-acre cost/i),
    ).toBeVisible();
  });
});
