import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Ration-and-FCR farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Feed Desk screen with
 * Herd, Mix, Water, Deliver, Growth, Hazards and History tabs; a bunk gauge; a
 * feed-lot shelf; suggestion cards ("Bunk is short - the pen is sorting
 * feed"); journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/49-ration-fcr-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Feeding shows the lots consumed, kilograms, bunk adequacy and a switch penalty when relevant.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no feed receipt shows lots consumed, kg, bunk adequacy and the switch penalty; the Ration card only opens inside a herd page and shows days on ration',
    );
    await expect(office.getByText(/bunk adequacy/i)).toBeVisible();
  });

  test('An incomplete ration is refused with the missing component named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('No herds on the farm yet.')).toBeVisible();
    test.fail(
      true,
      'gap: the "Ration incomplete: <missing>" refusal is only rendered inside a herd page, and a fresh farm has no herd to open',
    );
    await expect(office.getByText(/Ration incomplete/)).toBeVisible();
  });

  test('Water shortfall or freezing is visible with its effect on intake.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the water reserve meter and frozen-water share live only on a herd page, and no intake effect is stated on the Animals desk',
    );
    await expect(office.getByText(/water shortfall|frozen water/i)).toBeVisible();
  });

  test('A hazard is shown as clear, hazard or not assessed - never a false safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no hazard chip at all - no clear, hazard or not-assessed state for a feed ingredient',
    );
    await expect(office.getByText(/\bnot assessed\b/i)).toBeVisible();
  });

  test('Copper toxicity and treatment withdrawal persist and block the relevant outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('No herds on the farm yet.')).toBeVisible();
    test.fail(
      true,
      'gap: copper band and withdrawal clocks render only on a herd page, and no toxic outcome is persisted on the desk or shown blocking a sale',
    );
    await expect(office.getByText(/copper toxicity/i)).toBeVisible();
  });

  test('The growth curve distinguishes projected from persisted weight.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no growth-curve panel on the Animals desk, so a projected finish weight is never drawn against the persisted weight',
    );
    await expect(office.getByText(/growth curve/i)).toBeVisible();
  });

  test('A second feeding cycle reconciles feed cost and gain.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no cycle close-out reconciles feed cost against weight gain; the desk shows a Ration card but no fed-versus-gained summary',
    );
    await expect(office.getByText(/feed cost/i)).toBeVisible();
  });

  test('Lots, phases and mineral mixes are pickers; no raw lot id or tool name appears on the Feed Desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Feed Desk with Herd/Mix/Water/Deliver/Growth/Hazards tabs; feeding is a dialog opened from a herd page',
    );
    await expect(office.getByRole('tab', { name: 'Deliver' })).toBeVisible();
  });

  test('kg, shares, transition days and bunk space are bounded and unit-labelled, with defaults taken from the herd state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no mix or deliver form with bounded kg, component shares, transition days and bunk space is reachable from the desk hub',
    );
    await expect(office.getByText(/transition days/i)).toBeVisible();
  });

  test('The delivery preview shows lots consumed, bunk discount, switch penalty and cost before confirm, and the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the feed action preview has no bunk discount or switch-penalty lines, and no in-dialog receipt repeats them',
    );
    await expect(office.getByText(/bunk discount/i)).toBeVisible();
  });

  test('A hazard is shown as clear, hazard or not assessed - never a blank that reads as safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: a missing hazard is rendered as nothing at all, so a blank chip can be read as safe',
    );
    await expect(office.getByText(/hazard status/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the switch-penalty preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no switch-penalty preview on the Feed Desk for a test to name',
    );
    await expect(office.getByText(/switch penalty/i)).toBeVisible();
  });
});
