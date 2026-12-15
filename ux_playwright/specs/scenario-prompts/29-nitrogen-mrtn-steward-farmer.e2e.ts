import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Nitrogen-MRTN steward farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Nitrogen desk on the farmstead map with a
 * field N card, a credit stack, a timing card, an application ticket, an
 * uptake curve and a harvest export receipt; suggestion cards when a test is
 * pending or a timing window closes; journal and inbox lines for every
 * application.
 *
 * Analysis (Partially supported): the nitrogen readout is genuinely deep
 * (MRTN band, rotation credits, sufficiency word, pH and lime, soil pools and
 * daily flux, manure and compost), but it is scattered across the Crop, Manure
 * and Finance desks with no Nitrogen desk, no timing card, no mass-balance
 * table, no unit toggle, and a credit stack that never says which credits were
 * subtracted.
 */
const prompt = loadPrompt('scenario-prompts/29-nitrogen-mrtn-steward-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each credit is listed with its source and subtracted at most once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: credits are a single joined line under the field row with no per-source listing and no visible subtraction from the recommended rate',
    );
    await expect(
      office.getByRole('region', { name: /^Credit stack$/ }),
    ).toBeVisible();
  });

  test('Nitrate N and total N are shown separately.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk prints "Soil N" as one figure and a separate kg/ha pool line; nitrate N is never labelled against total N on one card',
    );
    await expect(
      office.getByRole('region', { name: /^Nitrogen pools$/ }),
    ).toBeVisible();
  });

  test('A timing block is explained and offers the next valid window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no timing card shows fall anhydrous, wet-spring retention, split-N windows or a top-dress cutoff, and a blocked apply names no next window',
    );
    await expect(
      office.getByRole('region', { name: /^Timing$/ }),
    ).toBeVisible();
  });

  test('Units are explicit on every number, with no mixed lb/ac and kg/ha.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    // The mix is real today: soil N in lb/ac and pools in kg/ha on one desk.
    await expect(office.getByText(/lb\/ac/).first()).toBeVisible();
    await expect(office.getByText(/kg\/ha/).first()).toBeVisible();
    test.fail(
      true,
      'gap: lb/ac and kg/ha are mixed across the desk (soil N in lb/ac, the nitrogen pool in kg/ha) with no unit toggle and no single unit system',
    );
    await expect(
      office.getByRole('button', { name: /^(lb\/ac|kg\/ha)$/ }),
    ).toBeVisible();
  });

  test('Harvest export is capped by the available pools and appears in the balance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harvest export receipt shows lb N removed capped by the pools, and no mass balance reconciles applied, uptake, export and losses',
    );
    await expect(
      office.getByRole('region', { name: /^Balance$/ }),
    ).toBeVisible();
  });

  test('A manure credit is compared with the MRTN readout before stacking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Manure desk shows application records and MMP compliance, but no manure-credit figure is set beside the MRTN readout before stacking',
    );
    await expect(
      office.getByRole('region', { name: /^Manure credit$/ }),
    ).toBeVisible();
  });

  test('When guidance or the final credited rate is not published, the UI says "unavailable" instead of guessing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the MRTN line prints the band and a rate as if final; there is no "unavailable" state for the final credited rate or for missing guidance',
    );
    await expect(office.getByText(/final credited rate/i).first()).toBeVisible();
  });

  test('No raw field, product or tool id is shown on the Nitrogen desk; ids live only in the ticket disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk lists raw field and record ids in the open, with no ticket disclosure hiding them',
    );
    await noEngineIds(page);
  });

  test('Rate, acres and product quantity are bounded, unit-labelled (with one unit system at a time) and defaulted from the band and field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog').first()).toBeVisible();
    test.fail(
      true,
      'gap: no rate, acres or product-quantity control is shown on the desk, and there is no single unit system; the N price is printed per lb while pools are in kg/ha',
    );
    await expect(office.getByText(/recommended range/i).first()).toBeVisible();
  });

  test('The application ticket shows the band, cost and cash before -> after, and ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no application ticket on the desk with band, cost and cash before -> after, and the action receipt offers no repeat action',
    );
    await expect(
      office.getByRole('region', { name: /^Application ticket$/ }),
    ).toBeVisible();
  });

  test('The Nitrogen desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field N card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Nitrogen desk and no field N card to return focus to; the Crop desk dialog is the surface checked instead',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /^Field N card$/ }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a field without a soil test renders "no test", never a zero nitrate value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no field N card exists, and the desk never prints "no test" for a field without a soil test - a missing nitrate reading is simply omitted',
    );
    await expect(office.getByText(/no test yet/i).first()).toBeVisible();
  });
});
