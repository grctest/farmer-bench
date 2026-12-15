import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Net metering and grid power - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Utilities" card with power status and
 * this month's electricity cost; an outage alert; the electricity line in the
 * expense breakdown; a "Can I sell power?" help card.
 */
const prompt = loadPrompt('sales-prompts/54-net-metering-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see the power state, the cost and what an outage stops.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/^Grid (up|DOWN)$/)).toBeVisible();
    await expect(office.getByText(/Generator/).first()).toBeVisible();
  });

  test('Reporting an outage and starting a generator both have visible consequences and costs.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no outage report form and no generator start action with a cost preview and receipt',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /report outage/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /start generator/i }),
    ).toBeVisible();
  });

  test('Electricity is presented as a cost with a real bill, never as an income.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no electricity bill panel with usage, rate, fixed fee and total; only a tariff line on a market record',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/electricity bill/i)).toBeVisible();
  });

  test('The absence of a grid-export path is explained in plain language with alternatives.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no no-export explainer; the Water & Energy desk instead publishes an export meter and a Settle export action',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/no grid-export or net-metering market/i),
    ).toBeVisible();
  });

  test('No UI element implies the farm can sell power when it cannot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Water & Energy desk shows a "Settle export" button and an export tariff, implying power can be sold',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /settle export/i }),
    ).toHaveCount(0);
  });

  test('The usage panel attributes cost to activities.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no usage panel with a chart, table or per-activity cost breakdown',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/usage/i).first()).toBeVisible();
    await expect(office.getByText(/irrigation/i).first()).toBeVisible();
  });

  test('An outage leaves a clear trail of what was offline and for how long.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no outage card or history listing offline assets and duration; the power panel only shows the current grid seam',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/off since day/i)).toBeVisible();
  });

  test('No outage id, asset id, tool name or JSON appears on the Utilities card, the outage sheet or the explainer; the asset is chosen from a picker.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the equipment and water desks print raw record ids, and there is no outage sheet with an asset picker',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test("The kWh field is bounded, unit-labelled and shows the cost live; the bill's rate, fee and total are labelled engine figures.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no kWh purchase field with a unit chip, live cost or min/max, and no bill rate/fee/total block',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/fixed fee/i)).toBeVisible();
  });

  test('The generator start shows daily cost, offline activities and cash after before it is confirmed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: starting the generator has no confirmation dialog with daily cost, offline activities or cash after',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/daily cost/i)).toBeVisible();
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('The generator start ends in an in-dialog receipt with the fuel line and "View utilities".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no generator start flow, so no receipt with a fuel line or View utilities action',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /view utilities/i }),
    ).toBeVisible();
  });

  test('The no-export state is reached from a help card, never a disabled mystery button, and axe reports nothing serious on it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no "Can I sell power?" help card; the only export surface is a live Settle export action',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /can i sell power\?/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('The utilities flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no utilities card or outage sheet to keyboard through; the Water & Energy desk is a records list',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('button', { name: /report outage/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
