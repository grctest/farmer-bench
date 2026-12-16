import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Regenerative no-till / cover-crop crop farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Soil desk with Field, Cover, Amendments,
 * Plan and Season tabs; the field card with soil and rotation strips;
 * suggestion cards ("The cover is 3 days from its termination credit"); journal
 * lines and inbox results.
 *
 * Analysis (Partially supported): the field and crop desks publish tillage,
 * residue, amendment and rotation state, the amendment drawer is a real
 * capped-effect surface with duration, and the cover-mix row prints its
 * termination window, but there is no Soil desk, no cover planting or
 * termination action in the Guided catalog, no tillage policy explanation or
 * refusal card, and no plan-versus-ledger variance.
 *
 * Results (prompt_results/agent-readiness-v6/regenerative-no-till-cover-crop-farmer):
 * partially functional; findings 0 high, 2 medium - plan-vs-ledger variance
 * counts only the two field-stamped harvest repair postings (F22-A) and a
 * graze-then-terminate cycle banks the full companion N credit (F22-B).
 * Verified: every tillage policy field has a live consumer, a till order on
 * no-till is refused with TILLAGE_SYSTEM_CONFLICT before it is appended,
 * termination is age-gated at 30 days and once per year, amendment caps are
 * enforced before charge, and rotation reaches quality.
 */
const prompt = loadPrompt('scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The tillage policy is visible on the field and persists across operations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The field conditions panel is real and the tillage chip lives there.
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no tillage policy card - at most a per-field Tillage chip appears when the engine publishes a tillage system, and nothing shows residue, fuel, wear or compaction effects or persistence across operations; results stage 2 verifies set_tillage_system persists field.tillageSystem and all five policy fields reach live consumers (scheduler fuel, agronomy erosion, crop-operations residue/compaction, field-weather settlement, P stratification), so only the explanation is missing',
    );
    await expect(office.getByText(/tillage policy/i)).toBeVisible();
    await expect(office.getByText(/fuel|compaction/i).first()).toBeVisible();
  });

  test('A till order on a no-till field is refused with two valid alternatives.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: tillageConflictReason surfaces only as a rejected form - there is no refusal card naming the policy with two buttons, "Change tillage policy" and "Terminate the cover instead"; results stage 5 verifies a till order on no_till/strip_till returns TILLAGE_SYSTEM_CONFLICT with tillageSystem and reason before the order is appended (contractor and co-op paths share tillageSystemForbids, and the invariant re-asserts it)',
    );
    await expect(office.getByText(/terminate the cover/i)).toBeVisible();
    await expect(office.getByText(/change tillage policy/i)).toBeVisible();
    await expect(office.getByText(/no-till is set/i).first()).toBeVisible();
  });

  test('A cover shows its age, minimum termination age and a nitrogen-credit range labelled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop guide')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cover panel - the cover-mix row shows only a window start and end, with no age against INTERCROP_MIN_TERMINATION_AGE_DAYS (30) and no nitrogen-credit range labelled estimate; results stage 5 verifies termination is refused before 30 days and banks 60% of standing biomass as residue plus an applyNutrients N credit, but F22-B shows terminateIntercrop pairs the full profile nitrogenCreditKgHa even after grazing cut forage to the 800 kg/ha floor, while the cover_mix path scales by remaining biomass',
    );
    await expect(office.getByText(/minimum termination age/i)).toBeVisible();
    await expect(office.getByText(/biomass|graz/i).first()).toBeVisible();
  });

  test('Amendments show cost, cap remaining and when the effect will appear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The drawer publishes slot use and duration when a profile exists.
    await expect(office.getByText('Amendments', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/slots|Not published - no field reports an amendment profile/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Amendments drawer reports applied profiles and days left, but the cost of an application and the remaining cap are not shown before applying, and no link goes from an amendment to its visible effect',
    );
    await expect(office.getByText(/cap remaining/i)).toBeVisible();
  });

  test('The plan view separates assumptions from ledger actuals, and a variance that cannot be attributed says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no plan-versus-actual view - "your assumptions" and "ledger actual" are never two columns, and an unattributable variance has no honest unavailable state; results F22-A verifies cropPlanLedgerVariance sums only debits stamped with the plan field id, and only two harvest repair postings carry it (crop-completion-harvest.ts:285,326), while seed, fertilizer, chemical, field-work, storage and sale postings are unstamped',
    );
    await expect(office.getByText(/your assumptions/i)).toBeVisible();
    await expect(office.getByText(/cannot attribute/i).first()).toBeVisible();
  });

  test('Rotation history is visible and its quality effect is explained at planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Rotation history is already well served.
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    test.fail(
      true,
      'gap: rotation history is shown, but the rotation quality effect is not repeated at the planting form where the decision is made',
    );
    await expect(office.getByText(/quality effect/i)).toBeVisible();
  });

  test('Harvest effects from cover and amendments are attributed in the lot passport.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: the lot passport attributes pest and disease stress only - there is no cover or amendment attribution on a harvested lot',
    );
    await expect(office.getByText(/lot passport/i)).toBeVisible();
  });

  test('The season view reconciles cover seed, amendments, field work and sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no Soil season view exists - the season recap has no soil row and nothing reconciles cover seed, amendments, field work and sale',
    );
    await expect(office.getByText(/season view/i)).toBeVisible();
  });

  test("No raw species, amendment or tool id is shown on the Soil desk; names are the catalog's player labels.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints raw field, product and record ids in monospace instead of only the catalog player labels',
    );
    await plainLanguage(page);
    await expect(office.getByText(/player label/i)).toBeVisible();
  });

  test('Every amendment rate is bounded by the cap remaining, unit-labelled and defaulted from the species or product.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the amendment rate is a generic form field - it is not shown bounded by the remaining cap with a kg/ha or lb/ac unit chip or a species default',
    );
    await expect(
      office.getByRole('spinbutton', { name: /rate/i }),
    ).toBeVisible();
  });

  test('The termination and amendment dialogs show cost, cap after and the credit range as an estimate, and end on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no termination dialog and the amendment path reuses the generic action form - no credit range labelled estimate, no cap-after line and no dedicated receipt',
    );
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
  });

  test('The Soil desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    // The Crops desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no Soil desk and no field card dialog to originate from, so Escape cannot return focus to one - it closes the Farm office',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /field/i }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: a nitrogen credit is always rendered as a range labelled estimate until termination settles it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no nitrogen-credit range labelled estimate is rendered anywhere - only a settled N kg/ha badge appears after an amendment is applied; results F22-B shows the companion termination settles the full profile credit unconditionally, so until it derives the credit from standing biomass the settled value cannot teach the range',
    );
    await expect(office.getByText(/nitrogen credit/i)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });
});
