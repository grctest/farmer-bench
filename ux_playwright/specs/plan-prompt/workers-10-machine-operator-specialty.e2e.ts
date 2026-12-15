import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Machine operator specialty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Work order builder for tillage,
 * planting, harvest and hauling; the machine card; the operator card; the
 * field operations board.
 *
 * Analysis (Partially supported): the machine detail already carries
 * condition, service hours, fuel, power, header/setting rows and field-
 * condition warnings, the work-order board flags an unqualified operator or a
 * service-due machine, and the contractor desk quotes crew weeks, but there is
 * no staged work-order builder that connects a header fit, combine settings
 * and a live loss number to a bind decision.
 */
const prompt = loadPrompt('plan-prompt/workers-10-machine-operator-specialty.md');

/** Open the Farm office on the Equipment desk. */
async function openEquipment(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

/** Machines as published in the raw turn context, for no-wear checks. */
function machinesJson(detail: { readonly context?: unknown }): string {
  const context = detail.context as { readonly machines?: unknown };
  return JSON.stringify(context.machines ?? {});
}

/** The header gate explanation, when a work order builder exists. */
function officeHeaderGate(page: Page) {
  return page.getByRole('dialog').getByText(/Doesn't fit this crop/);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can create, preview and run a harvest order without reading JSON.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: there is no staged work-order builder - the guided harvest entry binds only a machine and an operator, and header, settings and a live loss number have no path',
    );
    await expect(office.getByText(/Harvest setup/)).toBeVisible();
  });

  test('A machine that is grounded, laid up, cold, or out of fuel is blocked with a specific reason and a fix.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: the fleet only badges Down/Laid up/Repair when the engine reports them, cold-start risk is a note, and no blocked bind names a reason with a fix',
    );
    await expect(office.getByText(/Fuel below reserve/)).toBeVisible();
  });

  test('Header fit is enforced and explained before the order can start.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: header fit is a read-only "Header & loss" row - no picker exists, so crop fit is neither enforced nor explained',
    );
    await expect(office.getByText(/Doesn't fit this crop/)).toBeVisible();
  });

  test('Combine settings show their effect on loss inside the setup panel.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: settings are read-only rows with no green window, no "why" line and no live loss response',
    );
    await expect(office.getByRole('slider', { name: /Concave/ })).toBeVisible();
  });

  test('Capacity shortfall offers a priced contractor fallback instead of silently dropping work.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: the capacity board has no priced alternative - contractor quotes live on a separate desk with no link from the order flow',
    );
    await expect(office.getByText(/Custom combine/)).toBeVisible();
  });

  test('Engine hours, condition and service due dates are visible on the machine card at all times.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: the fleet row shows only a condition gauge with a tone - engine hours and service due dates appear only inside the machine dossier for a selected machine, with no band word or ring',
    );
    await expect(office.getByText(/Engine hours/)).toBeVisible();
  });

  test('Rejected orders consume no fuel or engine hours and mint no crop work.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const machinesBefore = machinesJson(before);
      const outcome = await submitAndSettle(page, sessionId, [
        {
          name: 'spray_field',
          args: { field_id: 'F-999', product_id: 'glyphosate', rate_l_ac: 1 },
        },
      ]);
      expect(outcome.ok, 'the machine order is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        machinesJson(after),
        'a refused order consumes no fuel or engine hours',
      ).toBe(machinesBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, argument name, JSON or id appears on the work order builder; headers and operators are named, not keyed.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: there is no work-order builder surface at all - machine rows lead with the raw id in mono text',
    );
    await expect(
      office.getByRole('region', { name: /Work order builder/ }),
    ).toBeVisible();
  });

  test('Every combine setting is bounded with a unit, a default and the green window marked; the loss figure is labelled an estimate.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: no combine settings panel exists, so none is bounded, unit-labelled, defaulted or windowed, and no loss estimate is drawn',
    );
    await expect(office.getByText(/Green window/)).toBeVisible();
  });

  test('The summary shows current machine state (hours, condition, fuel) beside each choice, and the whole deal is visible before Review.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: there is no work-order summary beside the choices and no deal block before Review - tailored previews exist for only six verbs',
    );
    await expect(
      office.getByText(/hours, fuel, wear, loss and cost/i),
    ).toBeVisible();
  });

  test('The completed order ends in an in-dialog receipt with hours, fuel, wear, loss and cost, and a "Do another order" action.', async ({
    page,
  }) => {
    const office = await openEquipment(page);
    test.fail(
      true,
      'gap: no order can run from the desk, so there is no receipt with hours, fuel, wear, loss and cost, and no "Do another order" action',
    );
    await expect(
      office.getByRole('button', { name: /Do another order/ }),
    ).toBeVisible();
  });

  test("At 360 px the builder has no horizontal overflow, axe reports no serious/critical violations, and a test fails if the header gate stops explaining itself.", async ({
    page,
  }) => {
    await openEquipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no header gate, so this test cannot fail when its explanation disappears',
    );
    await axeClean(page, { dialog: true });
    await expect(officeHeaderGate(page)).toHaveText(/Doesn't fit this crop/);
  });
});
