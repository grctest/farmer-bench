import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Root-crop storage specialist (potatoes and sugar beets) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Root Crop card on the farmstead map; a Root
 * desk with Field, Harvest, Storage, Lots and Sell tabs; suggestion cards ("Lot
 * P-3 has lost 4% and a grade - sell or move it"); journal lines and inbox
 * results.
 *
 * Analysis (Partially supported): the Storage desk already speaks root - it
 * converts capacity between cwt and tonnes, shows clamp condition and root
 * holding bands, and the lot passport reports storability and cumulative
 * storage loss - but there is no Root card or desk, no Guided action stores or
 * configures a root lot, and Night shrink and grade change are never posted as
 * visible lines.
 *
 * Results (prompt_results/agent-readiness-v6/root-crop-storage-farmer):
 * partially functional; findings 1 high, 0 medium, 0 low - store_root_crop
 * persists a caller clampCondition/frostProtection (defaulting to protected)
 * without requiring the paid protect-clamp path, so the best decay multiplier
 * is free (F24-01; ventilation is a free flag too). Verified: harvest stamps
 * storageQuality on the lot, root lots stay in cwt/t weight units, one Night
 * writer applies decay while the market system skips root lots, root lots
 * never use grain drying, and sale applies the grade/storage adjustment with
 * lien and withdrawal gates.
 */
const prompt = loadPrompt('scenario-prompts/24-root-crop-storage-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Harvest shows blight, cure outcome, damage, tare, units, grade and storage quality with their sources.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: the harvest readiness card shows grain moisture and loss, not a root harvest card with blight, cure outcome, damage, tare, units, grade and storage quality each with a source',
    );
    await expect(office.getByText(/tare/i)).toBeVisible();
  });

  test("Root storage capacity is in cwt, and a lot's occupancy converts correctly.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Structures already publish used / capacity with a free figure.
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(office.getByText('Capacity', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      "gap: the opening structures report bushels, not cwt - rootCapacityEquivalent exists but no root lot or cwt structure exercises it, so a lot's occupancy cannot be converted or compared; results stage 5 verifies occupancy is summed in cwt (excluding the lot being placed), overflow returns CAPACITY_EXCEEDED with the cwt shortfall and a bushel-equivalent display, and rootQuantityCwt is the conversion authority",
    );
    await expect(office.getByText(/cwt/).first()).toBeVisible();
    await expect(office.getByText(/shortfall/i).first()).toBeVisible();
  });

  test('Grain bin preparation and drying are never required for root curing.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no root curing path at all - the only Guided storage verb is "Dry stored grain", and the root guidance that says to skip grain-style drying is buried in a hints drawer; results stage 5 verifies store_root_crop never consults safeStorageMoisture or binPrepSpoilageMultiplier - a root lot cures by its storability record, not dryer moisture',
    );
    // The only storage verb in the Guided catalog is the wrong one for roots.
    const action = await openAction(page, 'dry-grain');
    await expect(action.getByText(/Dry stored grain/i).first()).toBeVisible();
    await expect(action.getByText(/root curing/i)).toBeVisible();
  });

  test('Storage conditions come from the structure, never from typed fields.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: clamp condition is a read-only fact only when a lot exists - no screen shows it as a property chosen by the structure, and configure_root_store (which decides clampCondition and hold days) has no Guided form; results F24-01 verifies store_root_crop takes clampCondition (or frostProtection: true) from the caller, defaults it to protected, and persists it free, while the intended path manage_storage protect-clamp charges PROTECT_CLAMP_COST_CENTS = 1,200 and raises storability by 0.1 to a 0.95 cap. The Night loss multiplier is protected 1, warm 1.8, wet 2.4, frozen 3',
    );
    await expect(office.getByText(/clamp/i).first()).toBeVisible();
    await expect(office.getByText(/1,200/).first()).toBeVisible();
  });

  test('Night shrink and grade change appear with a cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the passport shows a cumulative storageLossPct with no date, cause or rate, and no grade-change line is posted anywhere - a student cannot tell storage loss from a sale discount; results stage 7 verifies advanceStoredCropQuality is the single Night writer (called from agronomy), the market system explicitly skips root weight lots, loss scales with storability, clamp, ventilation and temperature/RH and is capped at 0.95, and storage dates use absolute ordinals across the year boundary',
    );
    await expect(office.getByText(/shrink/i).first()).toBeVisible();
    await expect(office.getByText(/grade change/i).first()).toBeVisible();
    await expect(office.getByText(/rate|cause/i).first()).toBeVisible();
  });

  test('Sale applies the grade and storage adjustment, freight, lien and withdrawal gates, and rejects a caller price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the settlement preview has grade-discount, storage and freight labels, but there is no root sale ticket to apply them together with the lien and withdrawal gates or to reject a caller price',
    );
    await expect(office.getByText(/caller price/i)).toBeVisible();
  });

  test('The season view reconciles storage capital, shrink, freight and sales.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no storage capital, shrink, freight or root sale line, so the pile cannot be reconciled',
    );
    await expect(office.getByText(/season view/i)).toBeVisible();
  });

  test('No raw lot, bin or tool id is shown on the Root desk; ids live only in the lot passport disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: structure and lot ids are printed in monospace throughout the storage desk, with no lot passport disclosure holding them',
    );
    await plainLanguage(page);
    await expect(office.getByText(/lot passport/i)).toBeVisible();
  });

  test('Quantity, build size and sell amount are bounded, unit-labelled (cwt, t, $/cwt) and defaulted from the lot or bin.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Guided build, store or sell control for roots, so quantity, build size and sell amount are neither bounded, unit-labelled in cwt/t/$/cwt nor defaulted',
    );
    await expect(
      office.getByRole('spinbutton', { name: /cwt|tonnes|quantity/i }),
    ).toBeVisible();
  });

  test('The store and sell dialogs show capacity and grade state next to the choice, and end on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: store_root_crop has no Guided form, so capacity and grade are never shown beside the choice and no root in-dialog receipt exists',
    );
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
  });

  test('The Root desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lot row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // The Storage desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no Root desk and no lot row dialog to originate from, so Escape cannot return focus to one',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /Inspect structure/ }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: a bin without a shrink reading renders "not measured", never 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no bin shows a shrink reading at all, so a missing one is not distinguished from a measured one - the desk never prints "not measured" for shrink',
    );
    await expect(office.getByText(/shrink not yet measured/i)).toBeVisible();
  });
});
