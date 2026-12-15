import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Input bulk-buyer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Market desk with an Inputs tab; a fuel
 * board; a yard tank gauge; a machine tank list; an input catalog; an order
 * dialog; a delivery queue; a shock banner; a cash strip with payables; a
 * season comparison; suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/65-input-bulk-buyer-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every fuel price names its basis and the same basis reconciles across gauge, order and work-order cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The fuel card really does publish its price ladder...
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    await expect(office.getByText('Delivery review')).toBeVisible();
    // ...but nothing reconciles that basis across the gauge, an order and a
    // work-order cost.
    test.fail(
      true,
      'gap: the fuel card names the quoted, delivered and pump bases, but no single basis is reconciled across the gauge, an order and a work-order cost',
    );
    await expect(office.getByText(/same basis/i)).toBeVisible();
  });

  test('The yard gauge shows capacity, incoming litres and any enforced reserve floor together.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The yard tank and the reserve floor really are on the card...
    await expect(office.getByText(/Yard tank/)).toBeVisible();
    await expect(office.getByText(/unreachable floor/)).toBeVisible();
    // ...but incoming litres are not shown.
    test.fail(
      true,
      'gap: the yard tank shows litres of capacity and the reserve floor, but no incoming litres',
    );
    await expect(office.getByText(/incoming/i)).toBeVisible();
  });

  test('An order shows tier discount, delivery fee, stock after and the cap remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The tier ladder and the delivery review are real...
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    await expect(office.getByText('Delivery review')).toBeVisible();
    // ...but no stock cap remaining is shown.
    test.fail(
      true,
      'gap: tier discount, delivery fee and tank after exist, but the stock cap remaining is never shown before an order',
    );
    await expect(office.getByText(/cap remaining/i)).toBeVisible();
  });

  test('A partial fill or rationed order is labelled and its cash reconciled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no order can be placed, so no partial fill or rationed label and no cash reconciliation exists',
    );
    await expect(office.getByText(/rationed/i)).toBeVisible();
  });

  test('A delivery posts once and the stock matches the order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery queue, so a delivery can neither post once nor be matched to its order',
    );
    await expect(office.getByRole('region', { name: 'Delivery queue' })).toBeVisible();
  });

  test('A shock shows its window, multiplier and the inventory that covers it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no active shock exists at the start, and the shock list (when present) shows no inventory cover',
    );
    await expect(office.getByText(/inventory cover/i)).toBeVisible();
  });

  test('Any value the engine does not publish - a future quote, a shock end date - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel')).toBeVisible();
    test.fail(
      true,
      'gap: there is no shock banner, and a future quote or shock end date is simply omitted rather than shown as an unavailable state',
    );
    await expect(office.getByRole('region', { name: 'Shock banner' })).toBeVisible();
  });

  test('The order form uses a whole-unit stepper bounded by stock cap and cash, with the input chosen from the catalog picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no order form - no whole-unit stepper with cap/cash bounds and no catalog picker',
    );
    await expect(
      office.getByRole('spinbutton', { name: /quantity|litres/i }),
    ).toBeVisible();
  });

  test('The order receipt - quantity, unit price, fee, total, cash line, delivery date - stays in the dialog until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no order is placed, so no receipt keeps the quantity, unit price, fee, total, cash line or delivery date',
    );
    await expect(office.getByRole('region', { name: 'Order receipt' })).toBeVisible();
  });

  test('A missing burn rate shows "not published", never zero use.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel')).toBeVisible();
    test.fail(
      true,
      'gap: a machine with no published burn rate shows nothing at all - there is no "burn rate not published" state and no zero-use guard',
    );
    await expect(office.getByText(/burn rate not published/i)).toBeVisible();
  });

  test('At 360 px the order dialog has no horizontal overflow, and axe reports no serious or critical violation on the desk or dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no order dialog - only the market desk inside the office dialog can be measured and scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Order dialog' }),
    ).toBeVisible();
  });
});
