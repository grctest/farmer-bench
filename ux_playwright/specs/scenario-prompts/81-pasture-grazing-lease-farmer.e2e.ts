import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Pasture and grazing-lease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk with a Pasture map; the Lease
 * sheet; the Rotation board; the Stocking card; the Reserves card; the season
 * summary.
 */
const prompt = loadPrompt('scenario-prompts/81-pasture-grazing-lease-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Leasing accepts exactly one basis (acres or AUM) and shows the conversion and rent schedule before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The lease sheet states the one-basis rule and the AUM conversion...
    await expect(
      office.getByText(/exactly one basis per agreement/i),
    ).toBeVisible();
    await expect(office.getByText(/1 AUM =/).first()).toBeVisible();
    // ...but there is no basis tab pair to confirm through.
    test.fail(
      true,
      'gap: the one-basis rule is explanatory text; no lease form shows per-acre and per-AUM tabs, a rent schedule preview, or a confirm',
    );
    await expect(office.getByRole('tab', { name: /AUM/i })).toBeVisible();
  });

  test("A leased field's path to grazable is explained without assuming a paddock-creation tool.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Pasture card names no path from a leased field to a grazable paddock and offers no assign step beyond a raw action',
    );
    await expect(office.getByText(/grazable/i).first()).toBeVisible();
  });

  test('Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no paddock card exists at the start, so rest days and residual are never shown before a graze, and no regrowth penalty is explained after',
    );
    await expect(office.getByText(/rest days/i).first()).toBeVisible();
  });

  test('Rotating rests the vacated paddock and the rest is visible on the tile.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no paddock tile with a rest counter, and no rotation action to rest a vacated paddock',
    );
    await expect(office.getByText(/rest \d+ of \d+/i).first()).toBeVisible();
  });

  test('Stocking density against the sustainable band is always visible, and overstocking consequences are explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Stocking card only renders when pasture rows exist; at the start there is no density reading against the sustainable band and no overstocking explanation',
    );
    await expect(office.getByText(/overstock/i).first()).toBeVisible();
  });

  test('Grazed intake reaches sufficiency and reserves without double counting pasture.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no grazed-intake or sufficiency readout, and the Reserves card explicitly says no daily herd consumption is published beside it',
    );
    await expect(office.getByText(/sufficiency/i).first()).toBeVisible();
  });

  test('The UI shows actual per-field intake when density aggregates all acres.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no per-field intake is shown beside the aggregated density, so the F1 intake/acre mismatch is never surfaced',
    );
    await expect(office.getByText(/intake per field|actual intake/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no pasture season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, field id or paddock id appears on the map or the lease sheet; paddocks read by name and number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: paddock rows print raw paddock ids in mono and there is no named paddock picker; the field id is likewise raw mono text',
    );
    await expect(office.getByText(/Paddock \d+ -/i).first()).toBeVisible();
  });

  test('Acres, AUM, rate and herd size are bounded, unit-labelled and defaulted; the inactive lease basis is disabled with a written reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no lease form, so acres, AUM, rate and herd size have no bounds, units, defaults or disabled inactive basis',
    );
    await expect(office.getByRole('spinbutton', { name: /acres|AUM/i })).toBeVisible();
  });

  test('The graze and lease confirm show the current state (rest days, residual, density, rent already paid) beside the choice, and the deal - cost, grazing days, rest needed, density after - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no graze or lease confirm step, so current state is never shown beside the choice and no deal is restated',
    );
    await expect(office.getByText(/density after/i).first()).toBeVisible();
  });

  test('A graze or rotate ends in an in-dialog receipt with `Do another`, and a rotation states `No cash moves`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no graze or rotate receipt exists, so neither "Do another" nor "No cash moves" is ever stated',
    );
    await expect(office.getByText(/No cash moves/).first()).toBeVisible();
  });

  test('A paddock with no grass reading shows "not measured", never a blank that reads as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no paddock row with a grass reading, so a missing reading can never be worded "not measured" instead of left blank',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The map and lease sheet render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no pasture map or tile view to measure at 360 px or axe-scan as a map',
    );
    await expect(
      office.getByRole('region', { name: /pasture map/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: grazing an unrested paddock is either blocked or explicitly overridden, and the regrowth penalty appears on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no paddock can be grazed, so an unrested graze is neither blocked nor overridden and no receipt can carry the regrowth penalty',
    );
    await expect(office.getByText(/regrowth penalty/i).first()).toBeVisible();
  });
});
