import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Storm outage automation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Power panel and Night card - an outage
 * banner, a generator card with kW and fuel, a load list with critical tags,
 * the automation list with state chips, the night ledger, and the recovery
 * receipt.
 *
 * Analysis (Partially supported): The power seam already shows grid state,
 * cause, remaining days, generator fuel and kW, reserve hours and paused
 * automation assets, but the load list, the per-night ledger, the recovery
 * receipt, the skip-reason cards and the refuel deal are missing or thin.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/storm-outage-automation-farmer):
 * verdict Mostly works; findings 1 high, 5 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/44-storm-outage-automation-farmer.md');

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
  test('The power card shows grid state, generator kW, fuel in litres and reserve hours.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    const grid = office.getByText(/Grid (up|DOWN)/);
    test.fail(
      (await grid.count()) === 0,
      'gap: the power seam is not published for this run, so no grid state is shown',
    );
    await expect(grid).toBeVisible();
    const fuel = office.getByText('Generator fuel (engine)');
    test.fail(
      (await fuel.count()) === 0,
      'gap: the power seam is not published for this run, so no grid state, generator kW, fuel litres or reserve hours are shown',
    );
    await expect(fuel).toBeVisible();
    await expect(office.getByText('Generator capacity')).toBeVisible();
    await expect(office.getByText('Reserve at this load')).toBeVisible();
  });

  test('An outage is bounded, and reporting again during it does not extend it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the outage day count is a read-only "day(s) remaining" line; nothing states the maximum, and reporting again is not shown to leave it unchanged - results stage 2 confirms a repeat report is refused unless extend, and SOA-07 shows extend can keep the grid down all year',
    );
    await expect(office.getByText(/already at its maximum/i)).toBeVisible();
  });

  test('A skipped automation names the outage as its reason.', async ({ page }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    test.fail(
      true,
      'gap: automation rows show a state chip but no plain sentence naming the grid outage as the skip reason - results stage 4 confirms rules really skip on power, but SOA-09 collapses no generator, too small and no fuel into one power_unavailable reason',
    );
    await expect(office.getByText(/skipped: no grid power/i)).toBeVisible();
  });

  test('Recovery accounts for every litre and resumes the rules in order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no recovery receipt reconciling litres burned with reserve and listing rules resumed in order; results stage 6 finds no GRID_RESTORED notice, and SOA-02 prices power from a terminal snapshot rather than the season history',
    );
    await expect(office.getByText(/recovery receipt/i)).toBeVisible();
  });

  test('A compound campaign outage step is visible in the queue.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: no campaign outage step is surfaced in the work queue with the storm step that triggered it - SOA-04 ignores the step declared duration (and collides with a same-day derecho as ALREADY_OUT), while SOA-05 has the power_outage playbook start_generator change no power state',
    );
    await expect(office.getByText(/storm step/i)).toBeVisible();
  });

  test('No raw tool name, JSON or rule id appears on a player surface; refuel and outage reports show the deal - cost, reserve after, bounded window - before commitment and each ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: automation and machine rows print raw record ids in monospace, and the refuel/outage forms show no cost or reserve-after preview with a receipt; SOA-03 also burns fuel regardless of the load carried',
    );
    await expect(office.getByText(/reserve after/i)).toBeVisible();
  });

  test('Litres and hours are bounded, unit-labelled and defaulted (a safe refuel amount), and an unpublished fuel reading is "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    const fuel = office.getByText('Generator fuel (engine)');
    test.fail(
      (await fuel.count()) === 0,
      'gap: the power seam is not published for this run, so no fuel litres are shown at all',
    );
    await expect(fuel).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel control with a bounded litres field or a safe default; an unpublished fuel reading is omitted rather than printed as "unavailable" - SOA-03 also makes the burn ignore the carried load, so the reserve in hours and the litres burned disagree',
    );
    await expect(office.getByText(/fuel unavailable/i)).toBeVisible();
  });

  test('Automation rows explain a skip in plain words, and resuming a rule is one keyboard-reachable action with its result visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    test.fail(
      true,
      'gap: no automation row offers a Resume control, so the skip explanation cannot be acted on from the row; SOA-09 also hides which cause (grid, generator, capacity or fuel) skipped it',
    );
    await expect(
      office.getByText(/Skipped: no grid power\. It will run again when power returns\./),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /resume .*(rule|automation)/i }).first(),
    ).toBeVisible();
  });

  test('The power panel and refuel dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openFleet(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no refuel dialog to open; only the Equipment desk could be measured',
    );
    await expect(page.getByRole('dialog', { name: /refuel/i })).toBeVisible();
  });

  test('A test names the behaviour: a refuel raises reserve hours by the posted litres, reporting again during an outage leaves the day count unchanged, and a rule resumes after recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: refuel cannot be posted from the panel without a dialog, the outage day count is not re-readable after a second report, and no rule resume action exists; SOA-03 and SOA-07 mean the reserve and the extension are not what the panel implies, and SOA-01 shows no 365-day continuity comparison exists',
    );
    await expect(office.getByText(/litres posted/i)).toBeVisible();
  });
});
