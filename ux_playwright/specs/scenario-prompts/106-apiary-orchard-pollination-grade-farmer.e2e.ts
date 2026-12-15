import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Apiary-to-orchard pollination-grade farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Orchard card and an Apiary card on the
 * farmstead map, plus a Pollination seam board; a block card with variety,
 * age, bearing status and bloom; a hive list with reserved and free colonies;
 * suggestion cards ("Orchard A blooms in 6 days - 4 hives needed"); journal
 * lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A block shows its bearing year and whether it can fruit this season.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Pollination seam board or block card; the Apiary and Perennials desks do not show a bearing year with a can-fruit-this-season line',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bearing year/i)).toBeVisible();
  });

  test('The seam board shows hives required, hives credited and living colonies.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no seam board exists; the Apiary desk lists hives but never shows hives required versus hives credited against living colonies',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hives required/i)).toBeVisible();
  });

  test('A bloom spray shows its apiary consequences before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no spray dialog that lists the hives on the block and the standing, fee and colony-health consequences before confirmation',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bloom spray/i)).toBeVisible();
  });

  test('The grade panel names each input and whether it is estimated or settled.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no grade panel; the fruit grade inputs (pollination, weather, spray, variety) are not listed as estimated or settled',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/grade panel/i)).toBeVisible();
  });

  test('The settlement ticket pays the apiary fee once and shows both enterprises in NAV.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no settlement ticket exists for the fruit lot and apiary fee, so the once-only fee and both NAV attributions are not shown',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/apiary fee/i)).toBeVisible();
  });

  test('A caller cannot inflate the hive count beyond the real colonies.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the hive count is not yet a picker over living colonies on a seam contract, so an inflated count cannot be attempted and refused',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/living colonies/i)).toBeVisible();
  });

  test('No tool name, JSON or colony id on the seam board or spray dialog; hives read "Hive 7 - strong - Orchard A".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the seam board and spray dialog do not exist, and the Apiary desk still shows raw colony ids rather than "Hive 7 - strong - Orchard A"',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Hive 7/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: hives within living colonies, hives/acre, spray rate, $/hive and acres.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no hive-count, hives/acre, spray-rate or $/hive controls exist with bounds and units',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hives\/acre/i)).toBeVisible();
  });

  test('The deal is visible before commitment: spray effects on standing, fee and colony health, plus the settlement preview for both enterprises.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no spray or settlement preview shows standing, fee and colony health effects for both enterprises before commitment',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/colony health/i)).toBeVisible();
  });

  test('The settlement ticket pays the apiary fee once, and the grade panel marks each input estimate or settled.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement ticket or grade panel, so the once-only apiary fee and each input label cannot be read',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/apiary fee/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the fee-once and hive-credit behaviour.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the seam board and spray dialog do not exist, so their 360 px layout and axe state cannot be measured and no fee-once or hive-credit test can name them',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hive credit/i)).toBeVisible();
  });
});
