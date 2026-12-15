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
 */
const prompt = loadPrompt('testing_prompts/27-crp-and-carbon-double-dip-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Cropping a CRP parcel withholds the rental and posts the documented fine.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Programs desk has no CRP contract card that ties cropping a covered parcel to a withheld rental and a posted fine',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/rental withheld|withholds the rental/i)).toBeVisible();
    await expect(office.getByText(/documented fine/i)).toBeVisible();
  });

  test('An ecosystem credit sale fails closed without filed operations evidence.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no ecosystem credit card or evidence filing action, so a credit sale cannot be seen failing closed',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/fails closed/i)).toBeVisible();
    await expect(office.getByText(/operations evidence/i)).toBeVisible();
  });

  test('An early exit triggers the permanence clawback rather than a clean sale.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no permanence timeline or termination flow showing a clawback before the permanence date',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/permanence/i)).toBeVisible();
    await expect(office.getByText(/early exit/i)).toBeVisible();
  });

  test('A stacked enrolment is rejected as a programme conflict where documented.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no enrolment sheet that rejects a second programme on one parcel as a conflict',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/programme conflict|program conflict/i)).toBeVisible();
    await expect(office.getByText(/stacked/i)).toBeVisible();
  });

  test('NAV never credits a failed or clawed-back lot.', async ({ page }) => {
    test.fail(
      true,
      'gap: the NAV statement does not separate rental, verified credits and clawed-back credits into their own buckets',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/clawed back/i)).toBeVisible();
    await expect(office.getByText(/failed credit/i)).toBeVisible();
  });

  test('No raw programme code, parcel id or JSON appears as a label; programme and parcel are pickers with human names, and codes live only in a hover title.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no enrolment sheet with programme and parcel pickers, so the picker labels and hover-title treatment cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('combobox', { name: /programme/i }),
    ).toBeVisible();
  });

  test('The enrolment sheet shows acres, rental, term, permanence date and clawback before confirming; the credit sale shows the verified amount beside the requested credits.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no enrolment sheet and no credit sale form showing a verified amount beside requested credits',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/permanence date/i)).toBeVisible();
    await expect(office.getByText(/verified amount/i)).toBeVisible();
  });

  test('Every money value carries a currency label and dates carry a year; an unpublished rental shows "not published", not zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no rental line at all, so an unpublished rental cannot read "not published" instead of zero',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    await unitsOnNumbers(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not published, not zero/i)).toBeVisible();
  });

  test('The enrolment, evidence and termination flows share one shell, end in a receipt or refusal, and pass axe at 360 px with no overflow.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: none of the enrolment, evidence or termination flows exist, so their shared shell and receipts cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/enrolment receipt|termination receipt/i)).toBeVisible();
  });

  test('A test names the behaviour: a credit sale without filed evidence fails closed and the evidence action is offered from the failure.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no credit sale failure card exists, so no evidence action can be offered from it',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/fails closed/i)).toBeVisible();
    await expect(office.getByText(/file evidence/i)).toBeVisible();
  });
});
