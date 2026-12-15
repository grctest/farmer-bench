import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * CRP-and-carbon double-dip farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Programs desk (CRP contract card), Parcel
 * map with programme overlays, Ecosystem credit card, Operations evidence
 * filing, Permanence timeline, Night transfer recap and the Finance statement.
 *
 * Analysis (Partially supported): Partially supported - the Programs desk is
 * unusually honest for a generic record view: it separates payment, AGI,
 * limit, premium and clawback, draws a dated timeline with named consequences,
 * derives spot-check and audit readiness, shows a NAV delta and warns about
 * stacking; but there is no CRP contract card, no permanence timeline, no
 * ecosystem credit card, no operations-evidence filing and no parcel overlays,
 * so the specific double-dip cannot be seen before it bites.
 */
const prompt = loadPrompt('testing_prompts/27-crp-and-carbon-double-dip-farmer.md');

/** Open the Programs desk and inspect the first program record. */
async function selectedProgram(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.locator('button[aria-pressed]').first();
  await expect(row).toBeVisible();
  await row.click();
  return office;
}

/** Open the guided program application and advance to the field step. */
async function applicationFieldStep(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided application' }).click();
  const wizard = office.getByRole('region', { name: 'Program application' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

/** Advance the application wizard to its review preview. */
async function applicationPreview(page: Page): Promise<Locator> {
  const wizard = await applicationFieldStep(page);
  await wizard.getByRole('button', { name: /ac$/ }).first().click();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Cropping a CRP parcel withholds the rental and posts the documented fine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // A selected record is read in full: money rows and a dated timeline.
    await expect(office.getByText('Financials').first()).toBeVisible();
    await expect(office.getByText('Timeline').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no CRP contract card that ties cropping a covered parcel to a withheld rental and a documented fine - the desk shows whatever fields a program record carries',
    );
    await expect(
      office.getByText(/rental withheld|withholds the rental/i),
    ).toBeVisible();
    await expect(office.getByText(/documented fine/i)).toBeVisible();
  });

  test('An ecosystem credit sale fails closed without filed operations evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Financials').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ecosystem credit card or evidence filing action - settle_ecosystem_credits has fields but no desk surface, verification status or before/after value, so a credit sale cannot be seen failing closed',
    );
    await expect(office.getByText(/fails closed/i)).toBeVisible();
    await expect(office.getByText(/operations evidence/i)).toBeVisible();
  });

  test('An early exit triggers the permanence clawback rather than a clean sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // The timeline names each dated entry and any consequence attached to it.
    await expect(office.getByText('Timeline').first()).toBeVisible();
    await expect(
      office.getByText(
        'Deadline, end-day, spot-check and audit dates with any named consequence.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no permanence timeline exists - the early-exit amount is never previewed and programTimeline attaches a consequence only when a clawback field shares the key stem',
    );
    await expect(office.getByText(/permanence/i)).toBeVisible();
    await expect(office.getByText(/early exit/i)).toBeVisible();
  });

  test('A stacked enrolment is rejected as a programme conflict where documented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Timeline').first()).toBeVisible();
    test.fail(
      true,
      'gap: stacked programmes are only a client-side string warning ("avoid stacking two programs") - no enrolment gate names the conflicting record and links it',
    );
    await expect(
      office.getByText(/programme conflict|program conflict/i),
    ).toBeVisible();
    await expect(office.getByText(/stacked/i)).toBeVisible();
  });

  test('NAV never credits a failed or clawed-back lot.', async ({ page }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // The NAV delta is derived and explicitly labelled an estimate.
    await expect(office.getByText('NAV delta').first()).toBeVisible();
    await expect(
      office.getByText('Delta is after − before when both are reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: NAV is one merged delta card - rental income, verified credits and clawed-back credits are not separated into buckets, so a failed credit can still read as positive',
    );
    await expect(office.getByText(/clawed back/i)).toBeVisible();
    await expect(office.getByText(/failed credit/i)).toBeVisible();
  });

  test('No raw programme code, parcel id or JSON appears as a label; programme and parcel are pickers with human names, and codes live only in a hover title.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationFieldStep(page);
    await plainLanguage(page);
    // The wizard does offer a program step and a field step.
    await expect(
      wizard.getByText(
        'Pick the field the application covers, or type the acreage.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: both pickers are lists of raw record ids in mono (no combobox with a human name), and the id is the primary label rather than a hover title',
    );
    await expect(
      wizard.getByRole('combobox', { name: /programme/i }),
    ).toBeVisible();
  });

  test('The enrolment sheet shows acres, rental, term, permanence date and clawback before confirming; the credit sale shows the verified amount beside the requested credits.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationPreview(page);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    // The preview already carries the program and the chosen acres.
    await expect(preview.getByText('Program')).toBeVisible();
    await expect(preview.getByText('Acres')).toBeVisible();
    await expect(preview.getByText('estimate')).toBeVisible();
    test.fail(
      true,
      'gap: the enrolment preview has no term, permanence end date or clawback amount, and there is no credit sale form with a verified amount beside requested credits',
    );
    await expect(preview.getByText(/permanence date/i)).toBeVisible();
    await expect(preview.getByText(/verified amount/i)).toBeVisible();
  });

  test('Every money value carries a currency label and dates carry a year; an unpublished rental shows "not published", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await unitsOnNumbers(page);
    const financials = office
      .locator('section')
      .filter({ hasText: 'Financials' })
      .first();
    await expect(financials).toBeVisible();
    test.fail(
      true,
      'gap: there is no rental line at all - no programme projection publishes a rental amount, so an unpublished rental cannot read "not published" instead of zero',
    );
    await expect(financials.getByText(/^Rental/)).toBeVisible();
  });

  test('The enrolment, evidence and termination flows share one shell, end in a receipt or refusal, and pass axe at 360 px with no overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: 'Guided application' }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: only the application wizard exists - there is no evidence or termination flow, no shared receipt/refusal shell, and no receipt for enrolment',
    );
    await expect(
      office.getByText(/enrolment receipt|termination receipt/i),
    ).toBeVisible();
  });

  test('A test names the behaviour: a credit sale without filed evidence fails closed and the evidence action is offered from the failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Financials').first()).toBeVisible();
    test.fail(
      true,
      'gap: no credit sale failure card exists, so no evidence action can be offered from it',
    );
    await expect(office.getByText(/fails closed/i)).toBeVisible();
    await expect(office.getByText(/file evidence/i)).toBeVisible();
  });
});
