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
 *
 * Results (prompt_results/agent-readiness-v6/pasture-grazing-lease-farmer):
 * partially functional; findings 0 high, 4 medium, 2 low - intake is
 * demand-limited while density aggregates all acres (PG-1), a bound-field lease
 * assigns the whole field (PG-4), vacated rest is credited 7 days per move
 * (PG-5), there is no paddock removal path (PG-6), lease_pasture drops caller
 * values without an echo (PG-2) and the water heater is a permanent one-time
 * purchase (PG-7); the prior 65th-paddock crash no longer reproduces.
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
      'gap: PG-2/PG-4 (Low/Medium) - there is no basis tab pair and no rent schedule preview before confirm: the form exposes per-acre and per-AUM inputs together (the engine refuses both with VALIDATION_ERROR and converts at 1 AUM = 1 acre), a bound-field lease assigns and prices the whole field even when fewer acres were asked, and superseded caller values are silently discarded',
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
      'gap: the paddock-creation tool does exist publicly (establish_paddock, max 64) and assign_pasture validates the field, but the Pasture card names no path from a leased field to a grazable paddock - its empty state just says "Establish one from a pasture field"',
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
      'gap: PG-5 (Medium) - check_rotation publishes restDays, canRotate, water and fence, but residual is only returned after a graze, no paddock exists at the start, and no regrowth penalty is explained after; rest is credited 7 days per rotation move plus 1 per Night, so the 21-day gate is met in about 3 days',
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
      'gap: PG-5 (Medium) - there is no paddock tile with a rest counter; rotate_pasture does rest the vacated paddock but credits 7 days at once (plus 1 per Night) instead of one day per calendar day',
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
      'gap: PG-1 (Medium) - no herd is grazing at the start, so there is no density reading against the sustainable band; animal units convert by species (beef/dairy 1.0, sheep 0.2, layer 0.005) and the penalty (up to 2 condition points, 0.05 mortality) is applied in the tick but density is not published, and the penalty sentence renders only for a grazing row',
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
      'gap: stage 6 confirms grazed intake credits the reserve without double counting, but there is no grazed-intake or sufficiency readout - the Reserves card explicitly says grazed intake and days of cover are not published',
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
      'gap: PG-1 (Medium) - per-field intake is explicitly not published; intake is demand-limited and debited field by field in order while density divides by every grazeable acre, so adding acres lowers the density reading without the herd eating from them, and the card cannot draw the discrepancy',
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
      'gap: stage 7 leaves economic viability not established (no 365-day run), and pasture rows exist in the recap but there is no split between technical support and economic viability',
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
      'gap: paddock rows print raw paddock ids in mono and there is no named paddock picker; field ids are raw mono text, so ids are the only labels',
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
      'gap: PG-4 (Medium) - there is no basis tab pair: acres, AUM, rate and herd size have no units or defaults in the form, the inactive basis is never disabled with a reason, and a bound-field lease assigns the whole field rather than the requested acres',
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
      'gap: there is no graze or lease confirm step - only a generic dry run - so current state (rest, residual, density, rent paid) is never shown beside the choice and no deal (cost, grazing days, rest needed, density after) is restated',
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
      'gap: no graze or rotate receipt exists, so neither "Do another" nor "No cash moves" is ever stated; a rotation posts no cash while a lease rent posts to rent/cash',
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
      'gap: no paddock row exists at the start; the residual is worded "not published" when absent, but a 0 cm reading and a missing reading still look alike in the summary row - "not measured" is never written',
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
      'gap: checkRotation does gate a 21-day rest, but PG-5 credits 7 days per move, so no paddock can be grazed at the start and an unrested graze is neither blocked nor overridden with a receipt carrying the regrowth penalty',
    );
    await expect(office.getByText(/regrowth penalty/i).first()).toBeVisible();
  });
});
