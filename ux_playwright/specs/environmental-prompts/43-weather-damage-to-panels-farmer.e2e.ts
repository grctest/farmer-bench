import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Weather damage to panels farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Structures desk - an asset list with
 * condition bars, capacity and value; a storm outlook strip; a hail swath
 * overlay on the farm map; a damage report card per event; the repair dialog;
 * and the NAV ledger. The damage report and repair dialog carry the depth.
 *
 * Analysis (Partially supported): Storm damage is settled on structures and
 * published as condition, storm-damage percent and resale value with a repair
 * tool, but there is no Structures desk, no per-event damage report, no hail
 * swath, no NAV write-down attribution and no repair-or-replace dialog - and
 * solar panels are not modelled as assets at all.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/weather-damage-to-panels-farmer):
 * verdict Partial; findings 1 high, 4 medium, 4 low.
 */
const prompt = loadPrompt('environmental-prompts/43-weather-damage-to-panels-farmer.md');

/** The Farm office dialog on the Equipment desk. */
async function openFleet(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Equipment', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Asset condition, capacity and value are visible before the next storm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    // Supported today: machine condition gauges on the fleet list.
    await expect(office.getByText('Fleet')).toBeVisible();
    const condition = office.getByText(/^Condition /);
    test.fail(
      (await condition.count()) === 0,
      'gap: the fleet publishes no condition reading for any machine',
    );
    await expect(condition.first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Structures desk; the Equipment desk shows machine condition but no per-asset capacity and value list, and no storm outlook strip - WD-07 adds that the structure status row carries no field, technology or linked site and always advertises repair_structure',
    );
    await expect(office.getByText(/capacity lost/i)).toBeVisible();
  });

  test('A damage event names its cause, asset, capacity lost and value lost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no damage report card; no hail, derecho or blizzard event is named with an asset and its capacity and value losses - WD-01 has every structure take the full regional severity of every event, WD-02 double-damages structures on fire, and WD-03 keeps the calibrated severity bands out of the damage',
    );
    await expect(office.getByText(/capacity lost/i)).toBeVisible();
    await expect(office.getByText(/value lost/i)).toBeVisible();
  });

  test('A repair previews cost, downtime and what it restores, and its receipt reconciles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no repair dialog for structures; the machine-care flow lists costs but no structure repair restores capacity or value with a reconciling receipt - WD-04 requires a completed loader construct order before any repair, with no insurance path',
    );
    await expect(office.getByText(/capacity restored/i)).toBeVisible();
    await expect(office.getByText(/value restored/i)).toBeVisible();
  });

  test('The hail swath can be read as a list, not only a map.', async ({ page }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no hail swath overlay and no text list of the assets inside it - WD-01 shows the swath is only applied to crops and field-linked infrastructure assets, never to structures or energy installations',
    );
    await expect(office.getByText(/hail swath/i)).toBeVisible();
  });

  test('An event with no registered structural damage says so plainly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: no damage event card exists to state that crops were hit but no structure damage was recorded; WD-01 also makes that statement untrue today, since every structure takes damage from every storm event',
    );
    await expect(
      office.getByText(/no structural damage was recorded/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or asset id appears on a player surface; the repair dialog shows quote, downtime and restored capacity/value before commitment and ends in a reconciling receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: machine rows print raw record ids in monospace, and no structure repair dialog exists to show a quote, downtime or restored capacity/value with a receipt - WD-07 has the status always advertise repair_structure even when WD-04 preconditions block it',
    );
    await expect(office.getByText(/structure repair/i).first()).toBeVisible();
    await expect(office.getByText(/reconcil/i)).toBeVisible();
  });

  test('Capacity, value and currency are unit-labelled with tabular figures, the storm outlook carries its uncertainty, and an unpublished value is "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no storm outlook band and no asset value readout; no structure card marks an unpublished value as unavailable - WD-06 has the declared extreme triggers aspirational against provisional live bands, and WD-08 lets settlement assume a pristine structure when its record is missing',
    );
    await expect(office.getByText(/storm outlook/i)).toBeVisible();
    await expect(office.getByText(/value unavailable/i)).toBeVisible();
  });

  test('The asset and crew pickers carry context and disabled reasons, and an expired quote is explained with a re-quote path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no structure asset picker or repair crew picker, so no context, disabled reason or expired-quote re-quote path is shown; WD-04 keeps the loader construct-order precondition out of the status too',
    );
    await expect(office.getByRole('button', { name: /re-quote/i })).toBeVisible();
  });

  test('The asset list and repair dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openFleet(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no structure asset list or repair dialog; only the Equipment desk could be measured',
    );
    await expect(page.getByRole('dialog', { name: /repair/i })).toBeVisible();
  });

  test("A test names the behaviour: a repair raises capacity and NAV by the posted amounts, and the hail swath's text list matches the highlighted map assets.", async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: no structure repair posts capacity or NAV, and no hail swath list can be compared with map highlights; WD-09 shows the persona counterfactual only varies power availability and an electricity lot, and WD-01 means siting makes no difference to hail exposure',
    );
    await expect(office.getByText(/repair posted/i)).toBeVisible();
    await advanceDay(page);
  });
});
