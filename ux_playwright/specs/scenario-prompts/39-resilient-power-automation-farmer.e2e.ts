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
 *
 * Analysis (Partially supported): the Equipment desk renders the power seam
 * (grid state, outage days, fuel, reserve hours, transfer state, paused
 * automation), the automation assets, rules and Nightly log, and the Work
 * Orders desk shows carry-over rows with a TTL bar; but there is no Uptime
 * board, no per-load critical list, no grid-drop simulator, no per-row
 * resume/cancel, no bounded timer editor, and no automation-capital haircut
 * line in NAV.
 */
const prompt = loadPrompt('scenario-prompts/39-resilient-power-automation-farmer.md');

/** The Equipment desk, where the power seam and automation cards live. */
async function powerDesk(page: import('@playwright/test').Page) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Power & backup' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Reserve hours and critical-load coverage are visible before an outage night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    // The power seam publishes fuel, reserve and load totals today...
    await expect(office.getByText(/reserve/i).first()).toBeVisible();
    const load = office.getByText(/kW/).first();
    if (await load.isVisible().catch(() => false)) {
      await expect(load).toBeVisible();
    }
    test.fail(
      true,
      'gap: reserve hours are a gauge, but no critical-load list shows what is covered and what stops - PowerSeamReadout has grid, fuel, kW, reserve and paused ids but no per-load list, so coverage is not visible before an outage night',
    );
    const loads = office.getByRole('region', { name: 'Critical loads' });
    await expect(loads).toBeVisible();
    await expect(loads.getByText(/covered/i).first()).toBeVisible();
    await expect(loads.getByText(/uncovered/i).first()).toBeVisible();
    await expect(loads.getByText(/protects/i).first()).toBeVisible();
  });

  test('A transfer switch that is not installed is shown as missing, with the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    const transfer = office.getByText(/transfer/i).first();
    if (await transfer.isVisible().catch(() => false)) {
      await expect(transfer).toBeVisible();
    }
    test.fail(
      true,
      'gap: the transfer switch is a readout (installed/none/not published); when it is missing no enabling action is offered beside it - the Guided catalog has no install-transfer action',
    );
    await expect(office.getByRole('button', { name: /transfer/i })).toBeVisible();
  });

  test('A paused rule or order names its cause and the next enabling tool.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    const pausedBadge = office.getByText(/paused/i).first();
    if (await pausedBadge.isVisible().catch(() => false)) {
      await expect(pausedBadge).toBeVisible();
    }
    test.fail(
      true,
      'gap: paused automation is listed with an asset id and kW, but no cause and no next enabling tool - every pause should name power, failed asset, operator or window',
    );
    const paused = office.getByRole('region', { name: 'Paused orders' });
    await expect(paused).toBeVisible();
    await expect(paused.getByText(/because|cause/i).first()).toBeVisible();
    await expect(paused.getByText(/next tool|fix/i).first()).toBeVisible();
  });

  test('Carry-over preserves standing rules and cancels stale orders with a priced sunk cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    // The paused rail does show the resume window and an auto-cancel countdown
    // when a paused order exists.
    const paused = page.getByText(/paused/i).first();
    if (await paused.isVisible().catch(() => false)) {
      await expect(paused).toBeVisible();
    }
    test.fail(
      true,
      'gap: no carry-over drawer lists standing rules and stale orders with their age, cause and a priced sunk cost before cancelling - resume/cancel verbs are only in the generic action list',
    );
    const drawer = page.getByRole('region', { name: 'Carry-over drawer' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('button', { name: /resume/i }).first()).toBeVisible();
    await expect(drawer.getByRole('button', { name: /cancel/i }).first()).toBeVisible();
    await expect(drawer.getByText(/\$\d/).first()).toBeVisible();
  });

  test('A failed well, barn or bin visibly blocks its function, and a repair restores it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    await expect(office.getByText(/Power & backup/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no infrastructure health list ties a failed asset to the function it blocks or offers the repair that restores that exact seam',
    );
    const health = office.getByRole('region', { name: 'Infrastructure health' });
    await expect(health).toBeVisible();
    await expect(health.getByText(/blocks/i).first()).toBeVisible();
    await expect(health.getByRole('button', { name: /repair/i }).first()).toBeVisible();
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
    await expect(office.getByText(/automation capital/i).first()).toBeVisible();
  });

  test('Coverage estimates are labelled as estimates, and any unpublished value shows "unavailable".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    // Fuel percentage is already an estimate and is labelled as one...
    const estimate = office.getByText(/estimate/i).first();
    if (await estimate.isVisible().catch(() => false)) {
      await expect(estimate).toBeVisible();
    }
    test.fail(
      true,
      'gap: no coverage figure is labelled "estimated from nameplate kW", and an unpublished coverage value has no "unavailable" state',
    );
    await expect(office.getByText(/estimated from nameplate/i).first()).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the Uptime board or a dialog; generators, assets and orders are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await powerDesk(page);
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
    const office = await powerDesk(page);
    await expect(office.getByText(/Power & backup/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no litres, threshold or outage-day input is rendered, so none is bounded, unit-labelled or defaulted - refuel is machine-only in the Guided catalog',
    );
    const refuel = office.getByRole('region', { name: 'Refuel' });
    await expect(refuel).toBeVisible();
    const litres = refuel.getByRole('spinbutton', { name: /litres/i });
    await expect(litres).toBeVisible();
    await expect(litres).toHaveAttribute('max');
    await expect(refuel.getByText(/^L$/).first()).toBeVisible();
    await expect(refuel.getByText(/out of range|over capacity/i)).toBeVisible();
  });

  test('Reserve hours, coverage and pause reasons sit beside the choice, and protected-value estimates are visually separate from posted costs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    await expect(office.getByText(/reserve/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no power choice carries reserve hours, coverage and pause reasons beside it, and protected value is not separated from posted cost',
    );
    const beside = office.getByRole('region', { name: 'Context beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/reserve/i)).toBeVisible();
    await expect(beside.getByText(/coverage/i)).toBeVisible();
    await expect(beside.getByText(/protected value/i)).toBeVisible();
    await expect(beside.getByText(/posted cost/i)).toBeVisible();
  });

  test('An action ends in an in-dialog receipt, and a test names it: installing a transfer switch moves the critical-load rows from uncovered to covered in the simulator.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await powerDesk(page);
    await expect(office.getByText(/Power & backup/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no in-dialog power receipt and no "what if the grid drops now?" simulator whose critical-load rows flip to covered after a transfer switch is installed',
    );
    const simulator = office.getByRole('region', { name: 'Grid-drop simulator' });
    await expect(simulator).toBeVisible();
    await expect(simulator.getByText(/uncovered/i).first()).toBeVisible();
    await expect(simulator.getByText(/what if the grid drops/i).first()).toBeVisible();
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });
});
