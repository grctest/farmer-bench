import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Root-crop storage specialist (potatoes and sugar beets) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Root Crop card on the farmstead map; a Root
 * desk with Field, Harvest, Storage, Lots and Sell tabs; suggestion cards ("Lot
 * P-3 has lost 4% and a grade - sell or move it"); journal lines and inbox
 * results.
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

  test('Root storage capacity is in cwt, and a lot\'s occupancy converts correctly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the opening structures report bushels; no root storage in cwt exists, so a root lot\'s occupancy cannot be converted or compared',
    );
    await expect(office.getByText(/cwt/).first()).toBeVisible();
  });

  test('Grain bin preparation and drying are never required for root curing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no root curing path at all, so the desk cannot show that grain bin preparation and drying are not required for it',
    );
    await expect(office.getByText(/root curing/i)).toBeVisible();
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
      'gap: no clamp condition or frost protection is shown as a structure property, and no typed storage-condition field exists to be replaced',
    );
    await expect(office.getByText(/clamp/i).first()).toBeVisible();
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
      'gap: no shrink line or grade-change line with a cause is posted on the desk; only stored lots and conditions are listed',
    );
    await expect(office.getByText(/shrink/i).first()).toBeVisible();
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
      'gap: no root sale ticket exists to apply grade and storage adjustments, freight, lien and withdrawal gates, or to reject a caller price',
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
      'gap: there is no season view reconciling storage capital, shrink, freight and sales',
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
      'gap: no quantity, build-size or sell-amount control exists on the desk, so none is bounded, unit-labelled in cwt/t/$/cwt or defaulted',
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
      'gap: there is no store or sell dialog for roots, so capacity and grade are never shown beside a choice and no in-dialog receipt exists',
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
      'gap: no bin shows a shrink reading at all, so a missing one is not distinguished from a measured one; the desk never prints "not measured" for shrink',
    );
    await expect(office.getByText(/shrink not yet measured/i)).toBeVisible();
  });
});
