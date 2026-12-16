import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Stones, bruising and rock ingestion - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field card with a stone-risk badge; harvest
 * preview dialog; root-crop lot card with a bruise-dockage row; machinery card
 * with condition and a downtime banner.
 *
 * Analysis (Partially supported): the field observation publishes stone load,
 * the crop tolerance, a bruise-risk percent and the after-pick values, and the
 * field-pass planner shows them in a meter with a stone-pass verb; harvest
 * prices stone bruising into the lot grade and rock ingestion into a repair
 * bill and machine downtime, and the Equipment desk shows out-of-service,
 * repair days and a repair quote - but the field card has no risk badge, the
 * harvest dialog previews neither dockage nor strike risk, no rock-trap
 * control exists, and the sale never attributes the bruise dockage.
 *
 * Results (prompt_results/agent-sales-readiness-v2/22-stone-bruise-rock-ingestion-farmer):
 * works with gaps; findings 1 high, 3 medium, 3 low - the rock-trap mitigation
 * is unreachable (H1), the combined stone loss is double-counted but not
 * disclosed (M1), rock damage is billed without a bound machine (M2),
 * downtime is not observable (M3), two rock bills can stack (L1), the stone
 * load is a field scalar with no zone read (L2) and the harvest explain omits
 * the quantity dock (L3).
 */
const prompt = loadPrompt('sales-prompts/22-stone-bruise-rock-ingestion-farmer.md');

/** The farm office with one desk open. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Stone risk is visible before harvest and explained in one plain sentence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    // The planner publishes the load-versus-tolerance sentence per field.
    await expect(
      office.getByRole('heading', { name: 'Stone and weed pass planner' }),
    ).toBeVisible();
    await expect(
      office.getByText(/tolerance|No stone survey reported/).first(),
    ).toBeVisible();
    // Engine authority (stage 1): stone load is a bounded 0-3 field scalar,
    // and the trap state the harvest reads is never projected.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: {} },
      ]);
      expect(status.ok, `field status should read: ${status.code}`).toBe(true);
      const fields = detailsOf(status)['fields'] as readonly Record<
        string,
        unknown
      >[];
      expect(fields.length, 'the farm has fields').toBeGreaterThan(0);
      const load = Number(fields[0]?.['stoneLoad']);
      expect(load, 'stone load is published').toBeGreaterThanOrEqual(0);
      expect(load, 'stone load is bounded to three classes').toBeLessThanOrEqual(
        3,
      );
      expect(
        fields[0]?.['rockTrap'],
        'the rock-trap state is projected',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      "gap: the stone read lives only in the Field pass planner - the field card and selected-entity summary carry no risk badge, so a field's risk is invisible unless the player opens that tool; H1 leaves the rock-trap mitigation unreachable and M1 publishes only the value-side 18% while the quantity dock is also applied",
    );
    await expect(office.getByText(/stone risk/i).first()).toBeVisible();
  });

  test('The harvest preview shows expected bruise dockage and rock-strike risk before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    await expect(
      office.getByRole('heading', { name: 'Stone and weed pass planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest dialog is a generic form - expected bruise dockage, rock-strike chance and machine wear are computed by the engine but never previewed',
    );
    await expect(office.getByText(/bruise dockage/i)).toBeVisible();
    await expect(office.getByText(/strike risk|strike chance/i)).toBeVisible();
  });

  test('The bruise dockage on the receipt equals the dockage previewed (or the preview shows a range and the reason for the final value).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bruise dockage is previewed or settled as a named line, so the two can never be compared - the sale ladder never names bruise even though it caps the grade; M1 applies the same stone load to quantity (18%) and value (18%) while the published risk says 18%',
    );
    await expect(office.getByText(/dockage range/i)).toBeVisible();
  });

  test('A rock strike produces a real repair cost and a real downtime that blocks listed work orders.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Equipment');
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: /Machines/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a repair quote and downtime days are published per machine, but no banner names the work orders blocked by that downtime, and no rock-strike event connects the bill to the field that caused it; M3 leaves outOfService and readyTick out of observation, and M2 bills a contractor harvest 25,000 c with no downtime at all',
    );
    await expect(office.getByText(/blocked work orders/i)).toBeVisible();
  });

  test('A mitigation (trap, speed, operator) shows its cost and its expected reduction before it is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    // A stone pass is the one mitigation the guided catalog offers.
    await expect(
      office.getByRole('button', { name: /Plan (stone )?pass/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the stone-pass verb shows no cost or expected bruise reduction, there is no rock-trap control (the engine reads a trap the player cannot fit), and no harvest-speed choice exists; H1 confirms no tool, handler or scenario ever sets rockTrap.engaged',
    );
    await expect(office.getByText(/expected reduction/i)).toBeVisible();
  });

  test('The player can always see which field and machine caused a loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    await expect(
      office.getByText(/tolerance|No stone survey reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the planner attributes risk to a field and the repair card to a machine, but no single loss card names both - the outcome details do not connect a strike to the field, the stone load or the blocked orders',
    );
    await expect(office.getByText(/field and machine/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the field, lot and machine.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: no harvest or strike result is posted with links to the field, lot and machine',
    );
    await expect(page.getByText(/links to the field/i)).toBeVisible();
  });

  test('The harvest preview shows dockage as a labelled estimate range, and the sale shows the actual dockage with a reason for any difference.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    await expect(
      office.getByRole('heading', { name: 'Stone and weed pass planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no labelled estimate range is shown before harvest, and the sale attributes no difference between the estimated and final dockage; L3 leaves the quantity dock out of the harvest explain block',
    );
    await expect(office.getByText(/estimate range/i)).toBeVisible();
  });

  test('Every field and machine is a picker with its state (stone risk, condition, downtime) shown, and a disabled machine says why.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    await expect(
      office.getByText(/tolerance|No stone survey reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no harvest field or machine picker carrying stone risk, condition and downtime - the field rows are read-only and a machine\'s unavailability is only a title attribute',
    );
    await expect(office.getByText(/machine is disabled/i)).toBeVisible();
  });

  test('Speed options are bounded and each shows its days/dockage trade-off in units before Harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Crops');
    await expect(
      office.getByRole('heading', { name: 'Stone and weed pass planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no bounded harvest-speed select and no days/dockage trade-off per option - the only speed figure is the planner\'s fixed "3 ac/h".',
    );
    await expect(office.getByText(/dockage trade-off/i)).toBeVisible();
  });

  test("At 360 px the preview and the map's list fallback have no horizontal overflow, controls are 44 px, and axe is clean with the harvest dialog open.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test("A test names that a rock strike's repair cost and downtime block the listed work orders.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Equipment');
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no repair card lists the work orders blocked by machine downtime, and no strike card pairs the repair cost with that list',
    );
    await expect(office.getByText(/repair cost and downtime/i)).toBeVisible();
  });
});
