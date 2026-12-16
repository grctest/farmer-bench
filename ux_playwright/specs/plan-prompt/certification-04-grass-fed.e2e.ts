import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Grass-fed certification - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a grass-fed card in the herd and pasture
 * views, a grazing-record reminder, and a premium preview at the first
 * livestock sale.
 *
 * Analysis (Partially supported): the Certification desk has a dedicated
 * Grass-fed certification card that already shows the program terms, the
 * eligibility line, the honest carryover warning, the dated grazing log, the
 * pasture rotation table and the "not modelled" claim limits, but there is no
 * paddock map link with grazing shading, no season summary of grazing days, no
 * per-paddock "no grazing recorded" state, no grazing record form with derived
 * days, and the premium is only reported inside a sale result.
 *
 * Results (prompt_results/entity-readiness/certification/grass-fed): partially
 * functional; findings 0 critical, 1 high, 3 medium, 4 low - livestock product
 * sales pass `productId` as `cropId`, so beef/lamb/milk can never earn the
 * grass-fed premium while plain corn/alfalfa sales can (GF-01); the premium is
 * prorated by acres over sale units (GF-02), the field-history corroboration
 * branch is dead (GF-03) and the record duty is not grazing-specific (GF-04);
 * `expiresAt` has no writer (GF-05), acres can exceed eligible-crop acres
 * (GF-06), the sales view under-reports expected records (GF-07) and NAV
 * counts the fee back as an asset (GF-08).
 */
const prompt = loadPrompt('plan-prompt/certification-04-grass-fed.md');

/** Open the Certification desk's hub. */
async function hub(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Certification programs')).toBeVisible();
  return office;
}

/**
 * Open the manual Apply for certification form from the tool index - the only
 * form that can start an application today.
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

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands that grass-fed is about pasture and grazing evidence, not just a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    // The program is offered by name in the apply form...
    await expect(
      action.getByRole('combobox', { name: /certification/i }),
    ).toContainText('Grass-Fed');
    test.fail(
      true,
      'gap: no surface frames the claim as pasture and grazing evidence on the guided side - the eligibility line and grazing log live one desk deep in a card the opening farm may not show; GF-04 also lets any corroborated spray record satisfy the record duty',
    );
    await expect(action.getByText(/grazing evidence/i)).toBeVisible();
  });

  test('Grazing records can be logged with evidence and are visible in a season summary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no grazing record form and no season summary of grazing days - the card counts records by kind only; GF-03 makes the field-history corroboration branch structurally dead because FieldHistoryEntry has no day',
    );
    await expect(office.getByText(/Season grazing/)).toBeVisible();
  });

  test('The premium appears only on eligible outlets with complete records.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: the premium is resolved inside the sale and reported only in a result - no pre-sale eligibility line or no-premium reason exists; GF-01 (High): livestock products never match the six-crop list, so the premium is dead where the claim applies and live on unrelated corn/alfalfa sales',
    );
    await expect(office.getByText(/No grass-fed premium/)).toBeVisible();
  });

  test('Audit and suspension are persistent and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    // Deadlines are listed, but not the audit itself...
    await expect(office.getByText('Related deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: no audit window, result or suspension banner with recovery is rendered - the seeded schedule is never read by the desk; the audit suspends for 365 days, fines 50,000 c when it catches an incomplete claim, and reinstate_certification is the paid recovery. GF-05 leaves the expiry alert unreachable',
    );
    await expect(office.getByText(/Suspension/)).toBeVisible();
  });

  test('The sale preview separates base price from the premium line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale preview block with base price, grass-fed premium and outlet rule - the premium is only inside the settlement result; when rendered, GF-02 means it is 10% x min(1, acres/saleUnits)',
    );
    await expect(office.getByText(/Outlet rule/)).toBeVisible();
  });

  test('Duplicate applications never charge twice.', async ({ page }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard does not disable Apply for an existing application and the refusal points at the Programs desk rather than the existing certification; ALREADY_ENROLLED names the existing application and charges nothing',
    );
    await expect(office.getByText(/already in transition/)).toBeVisible();
  });

  test('Pasture acres and paddock are picked from farm data, bounded and unit-labelled; grazing days are derived from the dates rather than typed.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    const acres = action.getByRole('spinbutton', { name: /acres/i });
    await expect(acres).toBeVisible();
    test.fail(
      true,
      'gap: the apply form has a bare acres number (min 0, no max, no step, no default) and no paddock picker - grazing days are never derived from dates because there is no record form; GF-06 lets acres go up to total farm acres (and the fee scales with them) although only six crops are covered',
    );
    await expect(
      action.getByRole('combobox', { name: /paddock/i }),
    ).toBeVisible();
    await expect(action.getByText(/days grazed/i)).toBeVisible();
  });

  test('An unlogged paddock reads "no grazing recorded", not 0 days.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: the paddock table prints rest days and residual cover only - a paddock with no record is indistinguishable from a rested one, so silence reads as zero days.',
    );
    await expect(office.getByText(/no grazing recorded/)).toBeVisible();
  });

  test('Apply and each grazing record end in an in-dialog receipt that shows the season total and what is still missing.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt carries neither the season total nor the missing records, and there is no grazing record form to receipt; GF-07 also under-reports expected records in the sales view',
    );
    await expect(action.getByText(/season total/i)).toBeVisible();
  });

  test('At 360 px the grazing log and paddock list do not overflow horizontally, and axe is clean with the record form open.', async ({
    page,
  }) => {
    await startFarm(page);
    await applyForm(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the grazing log and paddock list are not rendered on this session and no record form exists to open, so their layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText('Grazing log')).toBeVisible();
  });

  test('Activation timing is honest when the transition cannot finish this season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: no dated activation line or carryover sentence is rendered on the hub for grass-fed - the honest note lives only inside a card the opening farm may not show; with 0 transition years the application is certified at enrolment, so the honest line is about outlet coverage, not years',
    );
    await expect(office.getByText(/carryover|next season/i).first()).toBeVisible();
  });

  test('An ineligible outlet shows an explicit no-premium reason, never an absent line; the preview separates base price, premium and outlet rule.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale preview with separate base price, premium and outlet-rule lines, so an ineligible outlet has no explicit no-premium reason; outlet eligibility is enforced only for local_csa',
    );
    await expect(office.getByText(/No grass-fed premium/)).toBeVisible();
    await expect(office.getByText(/Base price/)).toBeVisible();
  });
});
