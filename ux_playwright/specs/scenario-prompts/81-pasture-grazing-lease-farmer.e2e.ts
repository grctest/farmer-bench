import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Pasture and grazing-lease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk with a Pasture map; the Lease
 * sheet; the Rotation board; the Stocking card; the Reserves card; the season
 * summary.
 *
 * Analysis (Partially supported): the Animals desk already has a rotation
 * board with rest and residual gates, a stocking gauge with the overstock
 * penalty, a reserves card and a grazing lease sheet that shows the honoured
 * rent basis, but there is no pasture map, no acre/AUM mode switch on the
 * lease form, no graze preview beyond the generic dry run, and per-field intake
 * is explicitly not published.
 */
const prompt = loadPrompt('scenario-prompts/81-pasture-grazing-lease-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Leasing accepts exactly one basis (acres or AUM) and shows the conversion and rent schedule before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no basis tab pair and no rent schedule preview before confirm - the lease form exposes per-acre and per-AUM inputs together and the engine silently honours AUM when both are filled; the one-basis rule is only explanatory text after signing',
    );
    await expect(office.getByRole('region', { name: 'Lease sheet' })).toBeVisible();
    await expect(office.getByText(/exactly one basis per agreement/i)).toBeVisible();
    await expect(office.getByText(/1 AUM =/).first()).toBeVisible();
    await expect(office.getByRole('tab', { name: /AUM/i })).toBeVisible();
  });

  test("A leased field's path to grazable is explained without assuming a paddock-creation tool.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Pasture card names no path from a leased field to a grazable paddock - its empty state tells the player to "Establish one from a pasture field", assuming a paddock-creation tool the prompt says not to assume',
    );
    await expect(office.getByText(/grazable|assign.*pasture/i).first()).toBeVisible();
  });

  test('Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no paddock exists at the start, so rest days and residual are never shown before a graze, and no regrowth penalty is explained after',
    );
    await expect(office.getByText(/rest days/i).first()).toBeVisible();
  });

  test('Rotating rests the vacated paddock and the rest is visible on the tile.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no paddock tile with a rest counter, and no rotation action exists to rest a vacated paddock',
    );
    await expect(office.getByText(/rest \d+ of \d+/i).first()).toBeVisible();
  });

  test('Stocking density against the sustainable band is always visible, and overstocking consequences are explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no herd is grazing at the start, so there is no density reading against the sustainable band; the overstock penalty sentence renders only for a grazing row',
    );
    await expect(office.getByText(/overstock/i).first()).toBeVisible();
  });

  test('Grazed intake reaches sufficiency and reserves without double counting pasture.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no grazed-intake or sufficiency readout - the Reserves card explicitly says grazed intake and days of cover are not published',
    );
    await expect(office.getByText(/sufficiency/i).first()).toBeVisible();
  });

  test('The UI shows actual per-field intake when density aggregates all acres.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: per-field intake is explicitly not published - density counts every assigned acre while intake is debited field by field, and the card cannot draw the discrepancy',
    );
    await expect(office.getByText(/intake per field|actual intake/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: pasture rows exist in the recap but there is no split between technical support and economic viability',
    );
    await expect(office.getByRole('region', { name: /season summary/i })).toBeVisible();
  });

  test('No raw tool name, JSON, field id or paddock id appears on the map or the lease sheet; paddocks read by name and number.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: paddock rows print raw paddock ids in mono and there is no named paddock picker; field ids are raw mono text',
    );
    await expect(office.getByText(/Paddock \d+ -/i).first()).toBeVisible();
  });

  test('Acres, AUM, rate and herd size are bounded, unit-labelled and defaulted; the inactive lease basis is disabled with a written reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no basis tab pair - acres, AUM, rate and herd size have no bounds, units or defaults, and the inactive basis is never disabled with a reason',
    );
    await expect(
      office.getByRole('spinbutton', { name: /acres|AUM/i }),
    ).toBeVisible();
  });

  test('The graze and lease confirm show the current state (rest days, residual, density, rent already paid) beside the choice, and the deal - cost, grazing days, rest needed, density after - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no graze or lease confirm step - only a generic dry run - so current state is never shown beside the choice and no deal is restated',
    );
    await expect(office.getByText(/density after/i).first()).toBeVisible();
  });

  test('A graze or rotate ends in an in-dialog receipt with `Do another`, and a rotation states `No cash moves`.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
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
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no paddock row exists at the start; the residual is worded "not published" when absent, but a 0 cm reading and a missing reading still look alike in the summary row',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The map and lease sheet render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no pasture map or tile view to measure at 360 px or axe-scan as a map',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('region', { name: /pasture map/i })).toBeVisible();
  });

  test('A test names the behaviour: grazing an unrested paddock is either blocked or explicitly overridden, and the regrowth penalty appears on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no paddock can be grazed at the start, so an unrested graze is neither blocked nor overridden and no receipt can carry the regrowth penalty',
    );
    await expect(office.getByText(/regrowth penalty/i).first()).toBeVisible();
  });
});
