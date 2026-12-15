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
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no tillage policy card; at most a per-field Tillage chip appears when the engine publishes a tillage system, and nothing shows it persisting across operations',
    );
    await expect(office.getByText(/tillage policy/i)).toBeVisible();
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
      'gap: no till-order refusal exists, and no refusal offers the two valid paths (change the policy, or terminate the cover)',
    );
    await expect(office.getByText(/terminate the cover/i)).toBeVisible();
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
      'gap: there is no cover panel showing age against the minimum termination age or a nitrogen-credit range labelled estimate',
    );
    await expect(office.getByText(/minimum termination age/i)).toBeVisible();
  });

  test('Amendments show cost, cap remaining and when the effect will appear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Amendments drawer reports applied profiles and days left at most; the cost of an application and the remaining cap are not shown before applying',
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
      'gap: the Crops desk has no plan-versus-actual view, so assumptions and ledger actuals are not separated and an unattributable variance has no honest state',
    );
    await expect(office.getByText(/your assumptions/i)).toBeVisible();
  });

  test('Rotation history is visible and its quality effect is explained at planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    test.fail(
      true,
      'gap: rotation history is shown, but the rotation quality effect is not explained in the planting flow',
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
      'gap: there is no lot passport on the desk attributing harvest effects to cover and amendments',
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
      'gap: no Soil season view exists to reconcile cover seed, amendments, field work and sale',
    );
    await expect(office.getByText(/season view/i)).toBeVisible();
  });

  test('No raw species, amendment or tool id is shown on the Soil desk; names are the catalog\'s player labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints raw product and record ids in monospace instead of only the catalog player labels',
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
      'gap: no amendment rate control exists on the desk, so the rate is neither bounded by the cap nor unit-labelled or defaulted',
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
      'gap: there is no termination dialog and the amendment path reuses the generic action form, with no credit range labelled estimate and no dedicated receipt',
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
    test.fail(
      true,
      'gap: there is no Soil desk and no field card dialog to originate from, so Escape cannot return focus to one',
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
      'gap: no nitrogen-credit range labelled estimate is rendered anywhere; only a settled N kg/ha badge appears after an amendment is applied',
    );
    await expect(office.getByText(/nitrogen credit/i)).toBeVisible();
  });
});
