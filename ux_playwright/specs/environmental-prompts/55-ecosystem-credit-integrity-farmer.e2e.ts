import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Ecosystem credit integrity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the ecosystem desk with the portfolio,
 * enrollment dialog, verification card, permanence banner, NAV line and
 * payment history.
 *
 * Analysis (Partially supported): Partially supported - the engine has a
 * complete enrollment, verification, settlement, NAV, permanence and expiry
 * model with tools to match, but the dashboard offers only generic program
 * records and one free-text settle form; there is no portfolio, verification
 * card, permanence banner or paper-versus-verified distinction anywhere.
 */
const prompt = loadPrompt('environmental-prompts/55-ecosystem-credit-integrity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The portfolio shows enrolled enterprises, accrued and verified units, status and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Enterprise coverage is the real surface today: one row per enterprise
    // from the server's capability data (integrity-desk.tsx:328-347).
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: no ecosystem desk or portfolio renders the ecosystem market records - they appear only as generic EntityRecordView rows and program sections, with no accrued/verified unit columns, status chips or NAV (programs-desk.tsx:32-35,429-451)',
    );
    await expect(office.getByText(/verified units/i).first()).toBeVisible();
    await expect(office.getByText(/accrued units/i).first()).toBeVisible();
    await expect(office.getByText(/\bNAV\b/).first()).toBeVisible();
  });

  test('Enrollment requires a recorded practice and shows the commitment and permanence terms.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment dialog - enroll falls into the generic specialist form with no enterprise picker, no acre bound, no commitment term and no permanence terms (action-catalog.ts:2634-2670)',
    );
    await expect(office.getByText(/commitment (term|period)/i)).toBeVisible();
    await expect(office.getByText(/permanence/i).first()).toBeVisible();
  });

  test('Verification compares credits to practice and lists gaps when it fails.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: there is no verification card - the generic receipt prints a code, not the evidence checklist or the gap list the engine returns (advanced-systems.ts:2129-2205)',
    );
    await expect(
      office.getByText(/verification.*gaps|gaps.*verification/i),
    ).toBeVisible();
    await expect(office.getByText(/evidence on file/i)).toBeVisible();
  });

  test('A permanence reversal and record expiry produce a visible clawback with a cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: there is no permanence banner - the clawback and expiry are computed by the engine but surface only as raw record fields or notices, never as an amount with a cause and a record link (ecosystem-markets.ts:680-722,833-929)',
    );
    await expect(office.getByText(/claw ?back/i).first()).toBeVisible();
    await expect(office.getByText(/expire/i).first()).toBeVisible();
  });

  test('NAV labels the credit value as an estimate until sale.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: the ecosystem NAV slice is a single untyped number with no basis line and no "estimate until sale" label (market-desk.tsx:1069-1073; protocol.ts:1451)',
    );
    await expect(office.getByText(/estimate until sale/i)).toBeVisible();
  });

  test('Unpublished credit values show an honest unavailable state.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: unpublished credit values are omitted rather than shown as unavailable with a reason',
    );
    await expect(
      office.getByText(
        /credit value.*(unavailable|not published)|(unavailable|not published).*credit value/i,
      ),
    ).toBeVisible();
  });

  test('No raw enterprise id appears; the enterprise is a picker and acres are bounded to the eligible parcel with a default.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: no enrollment form exists with an enterprise picker and acres bounded to the eligible parcel - recordId is a plain text field with no entity family (action-fields.ts:897-900)',
    );
    await expect(office.getByText(/eligible parcel/i)).toBeVisible();
    await expect(office.getByRole('combobox', { name: /enterprise/i })).toBeVisible();
  });

  test('Enrolled, verified and estimated units are visually distinct everywhere; NAV is labelled an estimate until sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: nothing distinguishes accrued, verified and estimated units - the prompt\'s central trust rule has no visual carrier, and the NAV has no estimate label',
    );
    await expect(office.getByText(/estimated units/i).first()).toBeVisible();
    await expect(office.getByText(/estimate until sale/i)).toBeVisible();
  });

  test('Enrollment ends in a receipt with the commitment and next verification date, and a permanence reversal names its cause and clawback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: no enrollment receipt exists with the commitment and next verification date, and no permanence reversal names a cause and clawback',
    );
    await expect(office.getByText(/next verification date/i)).toBeVisible();
    await expect(office.getByText(/claw ?back/i).first()).toBeVisible();
  });

  test('At 360 px the portfolio stacks without horizontal overflow and status is a word plus icon.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no portfolio table to stack at 360 px, and no credit status rendered as a word plus icon',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /Credit portfolio/ }),
    ).toBeVisible();
    await expect(office.getByRole('img', { name: /verified/i })).toBeVisible();
  });

  test('A test names the "enrolled is not verified" case and asserts the gaps list renders.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: enrolled and verified units are not shown side by side, and no gaps list renders for an unverified record',
    );
    await expect(office.getByText(/enrolled is not verified/i)).toBeVisible();
    await expect(office.getByText(/gaps?/i).first()).toBeVisible();
  });
});
