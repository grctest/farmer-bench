import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Organic certification - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Your farm's certification journey" card
 * in the plan queue from early game, with the organic timeline and the next
 * concrete step; a record reminder; an audit countdown.
 *
 * Analysis (Partially supported): the organic program exists with its exact
 * 3-year transition, 18% premium, 3,000¢/acre fee, annual record and 25% audit,
 * and the Certification desk shows those catalog numbers in a credentials table
 * while the generic application wizard and the apply_certification form can
 * start it; but organic has no detail card, no year-of-three timeline, no
 * records or audit tab, no buyer-eligibility list, and the "not certified this
 * season" sentence is missing from both the wizard preview and the form, so the
 * central honesty requirement is carried only by a small "3 yr" badge.
 *
 * Results (prompt_results/entity-readiness/certification/organic): partially
 * functional; findings 0 critical, 0 high, 2 medium, 5 low - the published
 * expected-record count disagrees with the sale gate (ORG-1) and the premium is
 * prorated by acres over sale units, collapsing 18% to ~0.1% at realistic
 * volumes (ORG-2); outlet gating is only enforced for local_csa (ORG-3), the
 * unreachability predicate is year-blind (ORG-4), certifications never expire
 * or renew (ORG-5) and the transitional fallback is dead (CF-01).
 */
const prompt = loadPrompt('plan-prompt/certification-01-organic.md');

/** Open the Certification desk's hub. */
async function hub(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Certification programs')).toBeVisible();
  return office;
}

/**
 * Open the manual Apply for certification form from the tool index. It is the
 * only form that can actually start an application today.
 */
async function applyForm(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index
    .getByRole('textbox', { name: 'Search tools' })
    .fill('Apply for certification');
  const entry = index
    .locator('ul button')
    .filter({ hasText: 'Apply for certification' })
    .first();
  await expect(entry).toBeVisible();
  await entry.click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

/** Open the hub, then the guided application wizard. */
async function wizard(page: Page): Promise<Locator> {
  const office = await hub(page);
  await office.getByRole('button', { name: 'Guided application' }).click();
  await expect(
    office.getByRole('region', { name: 'Program application' }),
  ).toBeVisible();
  await expect(office.getByRole('list', { name: 'Steps' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell that organic takes three years and cannot be completed in the current season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    // The programs table is here, with nothing organic-specific in it yet...
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: no organic card states "Year 1 of 3" or that it cannot be certified this season - the only transition cue would be a "3 yr" badge on an applied row, and the carryover sentence exists only inside the welfare and grass-fed cards; ORG-4 also makes `certificationUnreachableThisRun` year-blind, so CONFIRM_REQUIRED is demanded even in a 5-year run',
    );
    await expect(office.getByText(/Year 1 of 3/)).toBeVisible();
    await expect(office.getByText(/not certified this season/)).toBeVisible();
  });

  test('The application fee and its per-acre basis are shown before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await wizard(page);
    // The wizard has a real preview panel, but it never prices the fee...
    await expect(office.getByText(/The engine settles the real terms/)).toBeVisible();
    test.fail(
      true,
      'gap: the preview prints no per-acre fee and no total - feeCentsPerAcre appears as a bare number beside acres because only keys ending in "cents" are formatted as money; the engine charges 3,000¢ x acres once after all gates',
    );
    await expect(office.getByText(/3,000¢\/acre|\$30\.00\/acre/)).toBeVisible();
    await expect(office.getByText(/total/i)).toBeVisible();
  });

  test('Records with missing evidence cannot be logged and explain what is needed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no record form on the desk - log_certification_record is not in the curated catalog, so blank evidence is not refused at a field and nothing explains the missing kind; the engine requires fieldId or herdId, kind, day and yearIndex and corroborates them against real work',
    );
    await expect(office.getByText(/missing evidence/)).toBeVisible();
  });

  test('The premium is shown only for eligible buyers and only with complete records.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: no buyer-eligibility list ties the organic premium to status and record completeness - the premium is resolved inside the sale and reported only in the result; ORG-2 also collapses the 18% premium by treating sale units (bu/lb/kg/head) as acres',
    );
    await expect(
      office.getByRole('region', { name: 'Buyer eligibility' }),
    ).toBeVisible();
  });

  test('Audit and suspension states are visible, persistent and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    // Deadline rows are the only audit-adjacent surface...
    await expect(office.getByText('Related deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: no audit panel or persistent suspension banner with a recovery path is rendered - the reinstatement deadline is only an alert row, and the seeded schedule is never read by the desk; the audit is seeded, suspends and fines, and reinstate_certification is the real recovery. ORG-5: nothing sets expiresAt, so there is no renewal deadline at all',
    );
    await expect(office.getByText(/Suspension/)).toBeVisible();
  });

  test('Duplicate applications or payments never charge twice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await wizard(page);
    test.fail(
      true,
      'gap: the wizard does not check an existing application, so a duplicate is not refused with a link to the existing status - the engine refusal is only a generic sentence pointing at the wrong desk; ALREADY_ENROLLED is the engine guard and it names the existing application',
    );
    await expect(office.getByText(/already in transition/)).toBeVisible();
  });

  test('The timeline persists across year boundaries and is inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: no timeline view exists with year blocks, so persistence across years cannot be inspected - the slice does not even carry startedAt or certifiedAt; the application does persist records and status across the year boundary',
    );
    await expect(office.getByRole('region', { name: 'Timeline' })).toBeVisible();
    await expect(office.getByText(/Projected/)).toBeVisible();
  });

  test('The application shows the per-acre fee, the total, the acres and "not certified this season" before confirmation, and the receipt records it once.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    // The real form offers the program list and an acres field...
    await expect(
      action.getByRole('combobox', { name: /certification/i }),
    ).toContainText('USDA Organic');
    await expect(
      action.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the form shows no per-acre fee, no total and no "not certified this season" line - only the certification and acres inputs, and the unreachable-program refusal (CONFIRM_REQUIRED with unreachableThisRun, daysRemaining and feeCents) is discovered by resubmitting',
    );
    await expect(action.getByText(/not certified this season/)).toBeVisible();
  });

  test('A record cannot be logged without evidence, and the error sits at the field with the missing kind named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no record form and no field-level error naming the missing evidence kind - the record tool is only reachable from the raw tool index',
    );
    await expect(office.getByText(/missing evidence/)).toBeVisible();
  });

  test('The premium appears only for an eligible buyer with complete records, and a projected figure is labelled "Projected".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: no premium-per-buyer line exists and no projected figure is labelled "Projected" - certificationPremiumPct is computed by the sale tool but rendered nowhere; when it is rendered, ORG-2 means the paid share is min(1, acres/saleUnits) of 18%',
    );
    await expect(office.getByText(/Projected/)).toBeVisible();
  });

  test('A duplicate application is disabled with its visible reason and links to the existing status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await wizard(page);
    test.fail(
      true,
      'gap: the wizard never disables Apply for an existing application or links to its status; the engine refuses a duplicate with ALREADY_ENROLLED and charges nothing',
    );
    await expect(office.getByText(/already in transition since/)).toBeVisible();
  });

  test('At 360 px the hub table, timeline and dialogs do not overflow horizontally, and axe is clean with the wizard open.', async ({
    page,
  }) => {
    await startFarm(page);
    await wizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no timeline to lay out, so the criterion cannot be checked beyond the hub table and wizard shell',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Timeline' }),
    ).toBeVisible();
  });
});
