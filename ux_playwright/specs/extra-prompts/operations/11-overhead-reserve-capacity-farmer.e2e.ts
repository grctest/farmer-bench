import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Overhead-reserve-capacity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Capacity board at the top of the Work
 * Orders view - a crew-hour bar split into work and reserve, truck-slot pips,
 * and a per-phase line "4 of 9 crew hours free, 1 truck slot". The order
 * dialog footer repeats the binding limit.
 *
 * Analysis (Partially supported): the engine derives the reserve-adjusted crew
 * hours, truck bounds and queue behaviour, and the Work Orders desk now shows
 * slot pips and queue depth, but no surface shows the crew-hour bar, the
 * reserve slice, per-phase boards, truck bound/free pips or the bind-or-queue
 * footer the prompt is built around.
 *
 * Results (prompt_results/agent-extra-readiness/operations/overhead-reserve-capacity-farmer):
 * the overhead reserve is derived once by resolveOverheadReserveHours and used
 * by both dispatch and the capacity report, and crew-hour and machine bounds
 * are enforced in the dispatch loop with queueing on exhaustion; findings
 * 1 medium, 3 low - get_action_capacity does not net out bound operators or
 * trucks (F1), schedulableCrewSlots is advisory-only (F2), defaults are not a
 * baseline for crew or trucks (F3) and dispatchSlots counts duplicate ids (F4).
 */
const prompt = loadPrompt('extra-prompts/operations/11-overhead-reserve-capacity-farmer.md');

/** Open the Capacity board inside the Work Orders desk. */
async function capacityBoard(
  page: import('@playwright/test').Page,
): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(page.getByText('Capacity', { exact: true })).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The reserve is visible and deducted from every phase's usable hours.", async ({
    page,
  }) => {
    await capacityBoard(page);
    // The board is honest today: it says the reserve is not published rather
    // than dressing a default as live capacity.
    await expect(
      page
        .getByText(
          /Crew-hour bar and overhead reserve are not published|Capacity not published by the observation/,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Capacity board says the crew-hour bar and overhead reserve are not published in the observation; no reserve slice or per-phase deduction is shown. The engine deduction itself is verified: overheadReserveHoursForState is the single derivation used by dispatch and the capacity report (stage 3)',
    );
    await expect(
      page.getByText(/\d+ h total - \d+ h reserve = \d+ h schedulable/),
    ).toBeVisible();
  });

  test('Reported crew hours and truck slots match what the scheduler can bind.', async ({
    page,
  }) => {
    await capacityBoard(page);
    // The published slots are counted in words, not only as pips.
    await expect(page.getByText(/\d+ crew slots/)).toBeVisible();
    await expect(page.getByText(/\d+ machine slots/)).toBeVisible();
    test.fail(
      true,
      'gap: the board prints crew slots, machine slots and serviceable trucks, but says schedulable trucks is not reported and publishes no bound-versus-free crew hours; the pip helper is passed the same count twice (work-orders-desk.tsx:184-192). F1 (Medium): get_action_capacity reports raw crew slots and truck fleet size without subtracting bound operators or bound trucks, so it can overstate what dispatch will bind; F2: schedulableCrewSlots has no dispatch caller and disagrees with crewSlotsAfterReserves; F4: dispatchSlots counts non-unique bound ids',
    );
    await expect(page.getByText(/\d+ of \d+ bound/)).toBeVisible();
  });

  test('Extra orders queue rather than over-bind.', async ({ page }) => {
    await capacityBoard(page);
    await expect(page.getByText(/queued \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the board prints a queued count but no order footer or receipt shows a bind-or-queue decision with its deciding number. Dispatch itself queues instead of over-binding (availableSlotsFor and the truck gate, stage 7), but the queue row does not name the bound that stopped the order',
    );
    await expect(page.getByText(/will queue|it will bind/i).first()).toBeVisible();
  });

  test('Live state overrides capacity defaults, and the source of each number is labeled.', async ({
    page,
  }) => {
    await capacityBoard(page);
    test.fail(
      true,
      'gap: capacity numbers carry no "live" or "baseline" source label (capacityResourcesForState prefers live crew and machines but the board never says which), so a stale default cannot be told from the live state; F3 (Low): DEFAULT_CAPACITY_RESOURCES.crew/trucks are never used, so the "baseline" is documentation only',
    );
    await expect(page.getByText(/live crew/)).toBeVisible();
  });

  test('Unavailable capacity numbers show an honest state, never a stale default.', async ({
    page,
  }) => {
    await capacityBoard(page);
    // Either the observation publishes capacity or the board says it does
    // not; in both cases the reserve is named, not invented.
    await expect(
      page
        .getByText(
          /Crew-hour bar and overhead reserve are not published|Capacity not published by the observation/,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: observation.ts:5091-5096 coerces missing capacity fields with numberOr(..., 0), so a partially published observation reads as "zero crew slots" instead of "not available"; the CapacityView projection is only active, queued, paused, machineSlots, crewSlots and serviceableTrucks, so reserve and free truck slots can never reach the board',
    );
    await expect(page.getByText(/\d+ of \d+ crew hours/)).toBeVisible();
  });

  test('No raw tool name, phase code or JSON appears on a player surface; the phase reads "Morning / Afternoon / Evening / Night", and crew members are named people, not ids.', async ({
    page,
  }) => {
    await capacityBoard(page);
    test.fail(
      true,
      'gap: the capacity board has no phase selector, and the Crew panel prints the raw worker id in monospace beside a role instead of a named person',
    );
    await expect(page.getByRole('tab', { name: /^(Morning|Afternoon|Evening|Night)/ }).first()).toBeVisible();
    await noEngineIds(page);
  });

  test('Every number on the board carries a unit ("h", "slots") and its source ("live" or "baseline"), and the reserve is labelled where it is deducted.', async ({
    page,
  }) => {
    await capacityBoard(page);
    // Slots already carry their unit.
    await expect(page.getByText(/\d+ crew slots/)).toBeVisible();
    test.fail(
      true,
      'gap: no number carries a live/baseline source and the reserve is not labelled because it is not published',
    );
    await expect(
      page.getByText(/\d+ h total - \d+ h reserve = \d+ h schedulable/),
    ).toBeVisible();
    await expect(page.getByText(/baseline|live/).first()).toBeVisible();
  });

  test('The order footer states bind or queue with the deciding number before confirm, and the receipt repeats it after.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    test.fail(
      true,
      'gap: the action dialog has no capacity footer naming free hours, the order need and a bind-or-queue outcome, and its receipt does not repeat one',
    );
    await expect(page.getByText(/free - this order needs/)).toBeVisible();
  });

  test('A test names the reserve deduction: schedulable hours equal total minus reserve, and a hire raises the total without raising the reserve-adjusted free hours beyond the true gain.', async ({
    page,
  }) => {
    await capacityBoard(page);
    test.fail(
      true,
      'gap: no crew-hour bar is published, so total, reserve and schedulable hours cannot be compared before and after a hire',
    );
    await expect(
      page.getByText(/\d+ h total - \d+ h reserve = \d+ h schedulable/),
    ).toBeVisible();
  });
});
