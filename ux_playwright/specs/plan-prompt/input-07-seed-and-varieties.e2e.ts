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
 * Seed and varieties - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Seeds` card in the Shop; `Choose variety`
 * step in the planting wizard; a `Seed lot` picker with crop badges; a variety
 * report card after harvest.
 *
 * Analysis (Partially supported): the crop desk publishes a real variety table
 * and the plant form accepts variety, seed lot and a population factor, but the
 * dashboard itself says the lot picker and variety performance are "Not
 * published", the field-specific ranking exists only as an engine read tool,
 * and the population control is a raw 0.5-1.5 multiplier with no band, cost or
 * stand readout.
 *
 * Results (prompt_results/entity-readiness/inputs/seed-and-varieties):
 * partially ready; overall Partially functional, economics not evidenced;
 * findings 0 critical, 0 high, 2 medium (S-1, S-4), 3 low (S-2, S-3, S-5).
 */
const prompt = loadPrompt('plan-prompt/input-07-seed-and-varieties.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare varieties on price and traits and explain why one suits the field better.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Varieties', { exact: true }).first()).toBeVisible();
    // The table already lists each variety's traits side by side.
    await expect(
      office.getByRole('columnheader', { name: 'Variety' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Maturity' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: S-1/S-3 - the variety table is static catalog data with no field context - no suitability rank, no soil or history weighting, and no select-to-compare state; five crops have no variety at all and the canonical ranking can list the same variety id twice',
    );
    await expect(office.getByText(/best for field/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Population changes visibly affect seed cost and the expected stand before planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Seed lots & population', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: S-4/S-5 - populationFactor is a raw 0.5-1.5 multiplier with a one-line hint - no recommended band, no live seed-cost readout and no expected-stand estimate before planting; the sugar-beet population rests on a hardcoded seeds/lb assumption and no fixed-seed seed/variety response evidences the economics',
    );
    await expect(office.getByText(/recommended band/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A wrong-crop lot cannot be planted, with a clear reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Varieties', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: S-1 - the desk states the lot picker is Not published because lots carry no crop/variety binding, and the form\'s lot list is raw `${productId} (${lotId})` labels that cannot grey out a wrong-crop lot with a reason; crops without a variety have no choice at all',
    );
    await expect(office.getByText(/wrong crop/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The planting order names the exact lot it consumed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Varieties', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no planting order or receipt names the consumed seed lot - the review line is generic and the desk says lots carry no crop identity',
    );
    await expect(office.getByText(/lot consumed|consumed lot/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The variety report compares the result with the field's history.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Field performance', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: S-4 - the field performance table shows current figures only and the variety section says variety performance is Not published - no variety report compares a result with the field\'s history, and no committed fixed-seed variety response exists',
    );
    await expect(office.getByText(/variety report/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Cash and seed inventory move exactly once per order and per planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Crop inputs', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no seed order or planting receipt reconciles one inventory move to one cash posting',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('No raw tool name, JSON or lot id appears as the only identity; lots show crop, quantity and price, and the review names the exact lot in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Varieties', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no lot list with crop, quantity and price, and no review that names a lot in words - seed lots print the raw productId in monospace',
    );
    await expect(
      office.getByRole('combobox', { name: /Seed lot/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Population is bounded, unit-labelled (`seeds/ac`) and defaulted to the band, and the expected stand is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Seed lots & population', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: S-5 - no population field with a seeds/ac unit or recommended band exists, and no expected stand is labelled an estimate - only a gauge of catalog rate x acres; the sugar-beet figure is a hardcoded seeds/lb assumption',
    );
    await expect(office.getByText(/expected stand/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The review shows seed needed vs lot quantity, cost, expected stand, maturity fit and band warnings together, and planting ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Seed needed for \d+ ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no planting review exists - seed needed against lot quantity, cost, expected stand, maturity fit and band warnings are never shown together before a receipt',
    );
    await expect(office.getByText(/maturity fit/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A wrong-crop lot is disabled with its reason in text; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Varieties', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no lot picker exists, so no wrong-crop lot can be disabled with a visible reason',
    );
    await expect(office.getByText(/not plantable|wrong crop/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the comparison table and wizard have no horizontal overflow and axe is clean with the wizard open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no variety comparison table or planting wizard exists; only the Crops desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Variety comparison' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
