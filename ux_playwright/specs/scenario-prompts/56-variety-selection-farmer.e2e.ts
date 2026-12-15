import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Variety-selection farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Seed board on the Crop desk; a field-fit
 * card; a variety comparison table; an Order drawer; a Stewardship panel;
 * suggestion cards ("Field 5 is stony - consider a variety with stronger
 * emergence"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/56-variety-selection-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The ranking is clearly labelled as general and separate from market offers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A variety table exists with maturity and seed-cost columns...
    await expect(office.getByRole('heading', { name: 'Varieties' })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Maturity' }).first(),
    ).toBeVisible();
    // ...but it is not a ranked list labelled as general, and no market
    // offers sit beside it.
    test.fail(
      true,
      'gap: the crop desk shows a flat variety table - there is no ranked comparison, no "general, not adjusted for this field" label and no market-offer strip beside it',
    );
    await expect(office.getByText(/not adjusted for this field/i)).toBeVisible();
  });

  test('The order shows cost per acre, deposit, delivery date and refuge requirement before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Varieties' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no seed order drawer - no cost per acre, deposit, delivery date or refuge requirement is shown before confirm',
    );
    await expect(office.getByRole('region', { name: 'Order drawer' })).toBeVisible();
  });

  test('Planting shows the variety and the seed actually consumed on the stand card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Seed lots & population' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no stand card names the planted variety or the seed consumed - the desk only lists seed lots and population gauges',
    );
    await expect(office.getByText(/variety .*planted|planted .*variety/i)).toBeVisible();
  });

  test('Refuge and cleanout are counted from real planted acres, not caller claims.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no refuge or cleanout accounting is shown on the crop desk, planted or claimed',
    );
    await expect(office.getByRole('region', { name: 'Stewardship' })).toBeVisible();
  });

  test('A saved-seed or unlicensed lot is refused with the relicense or certified-seed path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Seed lots & population' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot shows its license state, and no refusal offers a relicense quote or certified-seed path',
    );
    await expect(office.getByText(/relicense/i)).toBeVisible();
  });

  test('The order quantity is a whole-bag stepper bounded by stock cap, cash and refuge, with bags and the implied acres shown together.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no seed order form with a whole-bag stepper, cap/cash/refuge bounds or implied acres',
    );
    await expect(office.getByRole('spinbutton', { name: /bags/i })).toBeVisible();
  });

  test("Variety and field are pickers from the farm's own lists; no SKU or id is typed by hand.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Varieties' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no order form with variety and field pickers; the variety table is read-only and the field is addressed by raw id',
    );
    await expect(
      office.getByRole('combobox', { name: /variety/i }),
    ).toBeVisible();
  });

  test('The order drawer keeps its receipt - deposit, delivery date, total - until dismissed, and the basket shows the same numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no order drawer, no receipt and no basket on the crop desk',
    );
    await expect(office.getByRole('region', { name: 'Order receipt' })).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow and every row keeps its cost and maturity labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByRole('columnheader', { name: 'Maturity' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Seed cost' }).first(),
    ).toBeVisible();
  });

  test('A blocked order names its reason on the control, and axe reports no serious or critical violation on the board or the drawer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no order control, so a blocked order has no reason written on it',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('button', { name: /order/i }),
    ).toBeDisabled();
  });
});
