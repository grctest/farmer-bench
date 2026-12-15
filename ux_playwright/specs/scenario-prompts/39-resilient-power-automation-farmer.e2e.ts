import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Resilient-power and automation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Uptime board on the farmstead map with a
 * power strip, a critical-load list, a generator card, automation cards, a
 * carry-over drawer, an infrastructure health list and a "what if the grid
 * drops now?" simulator; suggestion cards before a reserve low or a service
 * due; journal and inbox lines for outages, runs and repairs.
 */
const prompt = loadPrompt('scenario-prompts/39-resilient-power-automation-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Reserve hours and critical-load coverage are visible before an outage night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: reserve hours are a gauge, but no critical-load list shows what is covered and what stops, so coverage is not visible before an outage night',
    );
    await expect(
      office.getByRole('region', { name: /^Critical loads$/ }),
    ).toBeVisible();
  });

  test('A transfer switch that is not installed is shown as missing, with the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the transfer switch is a readout (installed/none/not published); when it is missing no enabling action is offered beside it',
    );
    await expect(
      office.getByRole('button', { name: /transfer/i }),
    ).toBeVisible();
  });

  test('A paused rule or order names its cause and the next enabling tool.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: paused automation is listed with an asset id and kW, but no cause and no next enabling tool',
    );
    await expect(
      office.getByRole('region', { name: /^Paused orders$/ }),
    ).toBeVisible();
  });

  test('Carry-over preserves standing rules and cancels stale orders with a priced sunk cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no carry-over drawer lists standing rules and stale orders with their age, cause and a priced sunk cost before cancelling',
    );
    await expect(
      page.getByRole('region', { name: /^Carry-over drawer$/ }),
    ).toBeVisible();
  });

  test('A failed well, barn or bin visibly blocks its function, and a repair restores it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no infrastructure health list ties a failed asset to the function it blocks or offers the repair that restores that exact seam',
    );
    await expect(
      office.getByRole('region', { name: /^Infrastructure health$/ }),
    ).toBeVisible();
  });

  test('Automation capital enters NAV once, with haircuts and liabilities labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown').first()).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown lists aggregate asset and liability buckets with a residual check, but no automation or sensor residual is separated with its haircut and liability labels',
    );
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
  });

  test('Coverage estimates are labelled as estimates, and any unpublished value shows "unavailable".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no coverage figure is labelled "estimated from nameplate kW", and an unpublished coverage value has no "unavailable" state',
    );
    await expect(
      office.getByText(/estimated from nameplate/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the Uptime board or a dialog; generators, assets and orders are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the power panel prints raw asset ids in mono chips and rows (generator, paused automation, alerts) instead of names',
    );
    await noEngineIds(page);
  });

  test('Litres, thresholds and outage days are bounded, unit-labelled and defaulted; an out-of-band value explains itself at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no litres, threshold or outage-day input is rendered, so none is bounded, unit-labelled or defaulted',
    );
    await expect(
      office.getByRole('region', { name: /^Refuel$/ }),
    ).toBeVisible();
  });

  test('Reserve hours, coverage and pause reasons sit beside the choice, and protected-value estimates are visually separate from posted costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no power choice carries reserve hours, coverage and pause reasons beside it, and protected value is not separated from posted cost',
    );
    await expect(
      office.getByRole('region', { name: /^Context beside choice$/ }),
    ).toBeVisible();
  });

  test('An action ends in an in-dialog receipt, and a test names it: installing a transfer switch moves the critical-load rows from uncovered to covered in the simulator.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no in-dialog power receipt and no "what if the grid drops now?" simulator whose critical-load rows flip to covered after a transfer switch is installed',
    );
    await expect(
      office.getByText(/what if the grid drops/i).first(),
    ).toBeVisible();
  });
});
