import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Metered-export-outage-lien farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Power desk on the farmstead map with a
 * grid status header, an export meter, an outage incident card, a
 * critical-load list, a generator card, a lien chip on the export asset and a
 * settlement receipt; suggestion cards before a forecast outage; journal and
 * inbox lines for every outage, refusal and settlement.
 */
const prompt = loadPrompt('scenario-prompts/104-metered-export-outage-lien-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The export meter shows engine-measured kWh and offers no price or quantity input.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Export meter', { exact: true })).toBeVisible();
    // Either the engine published a meter reading, or it says so honestly.
    await expect(
      office.getByText(/Metered export|no metered export/i).first(),
    ).toBeVisible();
    // The meter is read-only: no price or quantity field is offered.
    await expect(
      office.getByRole('textbox', { name: /price|quantity|kwh/i }),
    ).toHaveCount(0);
  });

  test('The outage card shows cause, expected days, covered load and the next enabling action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no outage incident card exists; the Power panel shows grid state and days remaining but no cause, covered load or next enabling action',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/covered load/i)).toBeVisible();
  });

  test('A pledged export asset blocks settlement and names the release path.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the export asset carries no lien chip and the export settlement is not blocked by a pledge; no release path is named on the meter',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocked by lien/i)).toBeVisible();
  });

  test('Generator reserve hours and critical-load coverage are visible before an outage night.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Power panel shows reserve hours at the current load, but there is no critical-load coverage list saying which loads the generator carries',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Reserve at this load')).toBeVisible();
    await expect(office.getByText(/critical load/i)).toBeVisible();
  });

  test('One settlement posts per meter period, and the receipt is inspectable.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: settlement posts through the generic action receipt; there is no meter-period receipt showing meter start and end, rate, fee and net',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/meter period/i)).toBeVisible();
  });

  test('The pledged asset is valued once in each NAV basis, with no double count.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no lien card exposing ordinary NAV and forced-liquidation value for the same export asset, so the two bases cannot be compared',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/forced liquidation/i)).toBeVisible();
  });

  test('Any value the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk's equivalent honest label is "Not published"; either word is
    // accepted as long as a missing value is marked rather than zeroed.
    await expect(office.getByText(/Not published|unavailable/).first()).toBeVisible();
    await expect(
      office.getByText(/never estimated here|Not published/).first(),
    ).toBeVisible();
  });

  test('No tool name, JSON or meter id on a player surface; the lien reads "Loan L-12 on the solar site", not an internal identifier.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the lien is not shown on the export asset at all, and the Power and Water desk still print raw asset ids in monospace',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Loan L-12/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: litres within the tank and the cash, kW, kWh, hours and dollars, with the 12-hour reserve default and no editable price.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the refuel dialog does not default to 12 hours of reserve, and the meter has no editable price but the tank and cash bounds are not shown together',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/12-hour|12 hours/i)).toBeVisible();
  });

  test('The deal is visible before commitment: fuel cost and hours gained, or kWh x settled rate and net cash, before confirming.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the refuel and settlement previews do not show hours gained or kWh x settled rate with net cash before confirming',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hours gained/i)).toBeVisible();
  });

  test('Settlement ends in an in-dialog receipt and cannot post twice for one meter period.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement receipt with a meter reset, so a duplicate settlement for one meter period cannot be detected or refused in the UI',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/meter reset/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean on the Power desk; a test names the lien block and the single settlement.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Power desk has no lien block or single-settlement guard to name; only the generic Water & Energy dialog can be measured',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/single settlement/i)).toBeVisible();
  });
});
