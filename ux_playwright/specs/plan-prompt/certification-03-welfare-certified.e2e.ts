import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Welfare certified - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Livestock welfare" card in the herd view
 * and the plan queue; a processor-relationship card; a certification checklist
 * for the herd.
 *
 * Analysis (Partially supported): the Certification desk already renders a
 * dedicated Welfare certification card with the program terms, activation
 * note, carryover warning, record count, per-herd welfare score with a text
 * band and a meter, and the processor outlet names, and the Animals desk shows
 * the same welfare readout per herd, but there is no processor standing, no
 * explained standing changes, no welfare-specific records drawer, no
 * application or audit timeline, no processor eligibility at sale, and the card
 * prints raw product ids.
 *
 * Results (prompt_results/entity-readiness/certification/welfare-certified):
 * partially functional; findings 0 critical, 2 high, 0 medium, 3 low - no
 * livestock outlet can earn the welfare premium and a livestock-only farm
 * cannot enrol, because the certification covers six feed crops (WF-F01), and
 * the premium is prorated by acres over sale units, collapsing 8% (WF-P1);
 * outlet eligibility is enforced only for local_csa (WF-L1), certifications
 * never expire or renew (WF-L2) and processor reputation is not linked to the
 * certification (WF-L3).
 */
const prompt = loadPrompt('plan-prompt/certification-03-welfare-certified.md');

/** Open the Certification desk and the welfare card inside it. */
async function welfare(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Welfare certification')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands that welfare certification is tied to herds and processors, not fields and grain buyers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    // The card is herd-scoped and names the processor outlets...
    await expect(
      office.getByRole('progressbar', { name: /H-001 welfare score \d+/ }),
    ).toBeVisible();
    await expect(office.getByText(/Processor outlets: \S/)).toBeVisible();
    // ...and the hub offers no acre control until the wizard is opened.
    await expect(office.getByLabel('Application acres')).toHaveCount(0);
  });

  test('Processor standing is visible and its changes are explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText(/Processor outlets: \S/)).toBeVisible();
    test.fail(
      true,
      'gap: processor standing is not modelled in the view - the outlets are a comma-joined list of names with no standing, band, recent changes or per-processor eligibility; WF-L3 notes that `recordWelfareReputation` moves standing at processor delivery but the certification neither reads standing nor changes it',
    );
    await expect(
      office.getByRole('region', { name: 'Processor relationship' }),
    ).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('The premium is shown only on eligible outlets with complete records.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    // The program terms are published on the card...
    await expect(office.getByText('8% premium')).toBeVisible();
    test.fail(
      true,
      'gap: the premium is resolved inside the sale and reported only in the result - no outlet eligibility, no premium preview and no explicit no-premium line with a reason exist in the client; WF-F01 (High): livestock sales pass `cropId: productId`, which never matches the six feed crops, so milk, meat, eggs and honey can never earn the 8%',
    );
    await expect(office.getByText(/No welfare premium at this processor/)).toBeVisible();
  });

  test('The activation timing is honest when the transition cannot finish this season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText('this season')).toBeVisible();
    test.fail(
      true,
      'gap: the card carries only a bare "this season" transition badge - the activation note and carryover sentence are conditional and there is no dated activation line or timeline; the catalog now has 0 transition years, so the certification is in-year reachable and the honest statement is about what the premium actually covers',
    );
    await expect(office.getByText(/carryover|available next season/i).first()).toBeVisible();
  });

  test('Audit and suspension are persistent and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    // The audit chance is a badge only...
    await expect(office.getByText('20% audit')).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit window, last result or suspension banner with a recovery path - the seeded schedule is never read by the desk; the audit suspends and fines when records are incomplete, and reinstate_certification is the recovery',
    );
    await expect(office.getByText(/Suspension/)).toBeVisible();
  });

  test('Duplicate applications never charge twice.', async ({ page }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText('Welfare certification')).toBeVisible();
    test.fail(
      true,
      'gap: Apply is not disabled once status exists and the refusal links to the Programs desk instead of the existing certification; ALREADY_ENROLLED is the engine guard and the fee is charged once',
    );
    await expect(office.getByText(/already in transition/)).toBeVisible();
  });

  test('Herd and processor inputs are pickers with human labels; head counts are whole numbers bounded by the herd, and no id is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index
      .getByRole('textbox', { name: 'Search tools' })
      .fill('Apply for certification');
    await index
      .locator('ul button')
      .filter({ hasText: 'Apply for certification' })
      .first()
      .click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action).toBeVisible();
    await expect(action.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
    test.fail(
      true,
      'gap: the apply form offers only a certification picker and a bare acres number - there is no herd picker (ear-tag/pen), no processor picker and no head count at all; WF-F01 also means a herd-only farm is refused because enrolment requires feed-crop acreage',
    );
    await expect(action.getByRole('combobox', { name: /herd/i })).toBeVisible();
    await expect(action.getByRole('combobox', { name: /processor/i })).toBeVisible();
  });

  test('Apply and each welfare record end in an in-dialog receipt (fee once, activation date, standing cause), and the standing delta is shown once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText('Welfare certification')).toBeVisible();
    test.fail(
      true,
      'gap: no welfare-specific receipt exists - the generic receipt stage shows no activation date and no standing delta, and there is no record form; WF-L3 means the standing delta is not certification-driven even when it is shown',
    );
    await expect(office.getByText(/standing \+/)).toBeVisible();
  });

  test('Herd and processor inputs are pickers with human labels; head counts are whole numbers bounded by the herd, and no id is typed. - covered products read as human names', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText('Covered livestock products')).toBeVisible();
    test.fail(
      true,
      'gap: covered products print raw product ids (e.g. cull-cow, graded-carcass) as outline badges instead of catalog names; the welfare premium is keyed to feed crops, not to those products (WF-F01)',
    );
    await expect(office.getByText('Cull cow')).toBeVisible();
  });

  test('At 360 px the welfare card and records drawer do not overflow horizontally, and axe is clean with the application dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await welfare(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no records drawer and no welfare application dialog to open, so their 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: /Welfare records/ }),
    ).toBeVisible();
  });

  test('The full timeline is inspectable after the run.', async ({ page }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText('Welfare certification')).toBeVisible();
    test.fail(
      true,
      'gap: the card is a static summary - no timeline of application, records, audit and sale events exists, and the AI cockpit has only a tool trace; WF-L2 means there is no expiry or renewal event to show either',
    );
    await expect(office.getByRole('region', { name: 'Timeline' })).toBeVisible();
  });

  test('An ineligible processor shows an explicit no-premium line with the reason and a link - never an absent premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    await expect(office.getByText('8% premium')).toBeVisible();
    test.fail(
      true,
      'gap: processor eligibility is not shown at all, so an ineligible processor has neither a no-premium line nor a link; WF-L1 gates outlets only for local_csa',
    );
    await expect(
      office.getByText(/No welfare premium at this processor/),
    ).toBeVisible();
  });

  test('Standing is announced as a labelled value and band, never colour alone; the meter animates only when reduced motion is off.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await welfare(page);
    // The herd welfare meter is a real labelled progress element...
    await expect(
      office.getByRole('progressbar', { name: /H-001 welfare score \d+/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no processor standing meter exists to announce a value and band, and nothing animates today so the reduced-motion rule is untested; the herd welfare meter is already a labelled progressbar',
    );
    await expect(
      office.getByRole('progressbar', { name: /standing/i }).first(),
    ).toBeVisible();
  });
});
