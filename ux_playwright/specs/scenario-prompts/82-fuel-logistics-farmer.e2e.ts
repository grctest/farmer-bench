import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Fuel-logistics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Fuel desk on the farmstead map; a yard
 * tank gauge; a machine tank list; a price board with the tier ladder; a
 * refuel dialog; a delivery queue; a shock banner; a burn ledger; a season
 * fuel report; suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/82-fuel-logistics-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every fuel price names its basis and the same basis reconciles across purchase, tank and work-order cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The yard shows a quoted price and a delivery fee...
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    await expect(office.getByText(/\/L quoted/).first()).toBeVisible();
    // ...but purchase, tank and work-order cost are never reconciled.
    test.fail(
      true,
      'gap: the quote is labelled but no purchase, tank or work-order cost is shown on the same basis, and there is no burn ledger to reconcile them',
    );
    await expect(office.getByText(/burn ledger/i).first()).toBeVisible();
  });

  test('The yard gauge shows capacity and incoming litres, and the machine reserve is labelled; a yard floor appears only if enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Capacity and the reserve floor are stated...
    await expect(office.getByText(/Yard tank \d+ \/ \d+ L/).first()).toBeVisible();
    await expect(office.getByText(/unreachable floor/).first()).toBeVisible();
    // ...but incoming litres are never shown.
    test.fail(
      true,
      'gap: the gauge shows on-hand litres and capacity but not incoming litres; the reserve is explained in prose rather than labelled per machine',
    );
    await expect(office.getByText(/incoming/i).first()).toBeVisible();
  });

  test('The tier ladder shows the unit price at each break and the delivery fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The ladder and the delivery fee are published...
    await expect(office.getByText('Delivery ladder').first()).toBeVisible();
    await expect(office.getByText(/Delivery adds \d+¢\/L/).first()).toBeVisible();
    // ...but the ladder shows discount percentages, not the unit price.
    test.fail(
      true,
      'gap: each tier row shows "N% off" instead of the unit price at that break, so the price per tier must be computed by the player',
    );
    await expect(office.getByText(/unit price/i).first()).toBeVisible();
  });

  test('A machine with no fuel tank is labelled, not silently exempt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the machine list only lists machines that have a tank; a machine without one is silently absent instead of labelled "no fuel tank"',
    );
    await expect(office.getByText(/no fuel tank/i).first()).toBeVisible();
  });

  test('A delivery posts once and the tank matches the delivered litres, including a partial load.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery queue or order action, so a delivery cannot post once, match the tank, or show a partial load',
    );
    await expect(
      office.getByRole('region', { name: /delivery queue/i }),
    ).toBeVisible();
  });

  test('A dry tank pauses work and recovery resumes the same order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/unreachable floor/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no work order shows a dry-tank pause, and there is no resume path back to the same order',
    );
    await expect(
      office.getByRole('button', { name: /resume/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a future price, a shock end date - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no shock banner, so a future price or shock end date has no surface on which to be honestly unavailable',
    );
    await expect(
      office.getByRole('region', { name: /shock/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the fuel board or in the refuel dialog; every litre figure carries its unit and every price its basis.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Litres carry their unit on the yard line...
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    // ...but machine rows lead with a raw machine id, and there is no refuel dialog.
    test.fail(
      true,
      'gap: machine tank rows print raw machine ids in mono and there is no refuel dialog to check for labelled machine choices',
    );
    await expect(
      office.getByRole('dialog', { name: /refuel/i }),
    ).toBeVisible();
  });

  test('Litres are bounded by usable headroom with a default, grade defaults to the season, and the slider stops at the safe maximum with the reason stated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel dialog, so litres have no bounds, default, grade or safe-maximum reason',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible();
  });

  test('The dialog shows current tank, incoming litres and cash before the order beside the new choice, and the deal - unit price, fee, total, tank after, cash after - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Delivery ladder/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel dialog, so current tank, incoming litres and cash are never shown beside a new order, and no cash-after deal is previewed',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('Every order ends in an in-dialog receipt with ordered vs delivered litres and `Do another`; a partial delivery reconciles its cash line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no order can be placed, so there is no receipt with ordered versus delivered litres, no "Do another" and no cash reconciliation',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('Empty and not-measured tank states are worded differently; neither renders as a silent zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: every tank renders as a bare number, so an unmeasured tank would read as 0 L with no separate wording',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The board and dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel dialog to render at 360 px or axe-scan; only the Fuel card exists inside the office dialog',
    );
    await expect(
      office.getByRole('dialog', { name: /refuel/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: an order larger than the tank headroom is clamped with the reason, and a rationed delivery posts cash for delivered litres only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The delivery review already states the maximum and the tank after it...
    await expect(office.getByText(/Max .* L · tank after/).first()).toBeVisible();
    // ...but no order form enforces it and no rationed delivery reconciles cash.
    test.fail(
      true,
      'gap: the maximum is a read-only line; there is no order form that clamps the litres with a reason, and no rationed delivery receipt reconciling cash to delivered litres',
    );
    await expect(office.getByText(/rationed/i).first()).toBeVisible();
  });
});
