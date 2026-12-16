import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Fuel that actually gates and costs - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Fuel card on the Machinery desk (yard
 * tank, machine tanks, burn forecast, delivered price), the work-order pause
 * card, the ledger strip, and the journal.
 *
 * Analysis (Partially supported): the engine burns diesel from real tanks,
 * enforces the 5 L reserve by pausing dry orders, prices bulk deliveries and
 * posts fuel expense, and the Machinery desk now carries a real Fuel card, but
 * the refuel form is still an unbounded generic schema form with no tier
 * ladder, delivery-day quote or reconciliation, and no burn forecast or
 * automation draw reaches the player.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer):
 * FAILS THE LEDGER LEG, PASSES THE GATING LEG - the reserve floor is a real gate
 * and the tank is really drawn, but the same litre is expensed twice and a
 * nearly dry tank can still work one phase; findings 0 critical, 1 high,
 * 2 medium, 0 low (FR-01..FR-03).
 */
const prompt = loadPrompt('extra-prompts/interaction/12-fuel-reserve-gating-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request, {
    seed: 'ux-fuel-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** The Machinery desk with the Fuel card visible. */
async function fuelDesk(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A work order does not dispatch on an empty tank; it pauses with a refuel action and resumes after fuel.', async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    // The card already states the pause rule for the reserve floor.
    await expect(
      office.getByText(
        /A machine tank keeps its reserve as an unreachable floor; field work pauses when only the reserve is left\./,
      ),
    ).toBeVisible();
    // Results layer (stage 4): the reserve is a real 5 L floor with live
    // consumers, and the machinery status publishes it per machine.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_machinery_status' },
      ]);
      expect(status.ok, `the machinery status answers: ${status.code}`).toBe(
        true,
      );
      const text = JSON.stringify(status);
      const reserves = [...text.matchAll(/"fuelReserveL":(\d+)/g)].map(
        (match) => Number(match[1]),
      );
      for (const reserve of reserves) {
        expect(reserve, 'FUEL_TANK_RESERVE_L is 5 litres').toBe(5);
      }
    });
    test.fail(
      true,
      'gap: the pause/refuel row renders only when an order is already held; no seeded dry-tank scenario drives the gate, and no resume-after-fuel receipt exists; FR-03 (medium) - the resume paths and get_work_order_resume never check fuel',
    );
    await expect(office.getByRole('button', { name: 'Refuel' })).toBeVisible();
    await expect(office.getByText(/resumes? after (the )?fuel/i)).toBeVisible();
  });

  test("Each operation's tank draw matches the litres reported, and the machine row shows the tank after.", async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    // Machine rows already show the tank and usable litres.
    await expect(
      office.getByText(/tank \d+.*usable \d+ L|No machine tank readings published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: machine rows show tank and usable litres, but no per-operation draw or tank-after figure; FR-02 (medium) - dispatch only refuses at <= 5 L, so a tank just above the reserve can work one full phase while the physical draw is capped at the reserve and the ledger charges the full theoretical burn',
    );
    await expect(office.getByText(/drew \d+ L|litres burned/i)).toBeVisible();
  });

  test('A refuel order posts its quoted delivered cost and lands the litres on the stated day and tank.', async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    await expect(office.getByText('Delivery review')).toBeVisible();
    test.fail(
      true,
      'gap: refuel opens the generic action form; there is no in-dialog receipt tying the posted cost to the delivery day and the tank (the receipt stage shows at most four *Cents lines); FR-01 (high) - the diesel is expensed at refuel (fuel_expense/inventory) and again at work (fuel/inventory), so the quoted cost is double-booked',
    );
    await expect(office.getByText(/Ordered \d+ L at/)).toBeVisible();
  });

  test("The scheduler's posted fuel cost reconciles with litres burned and the delivered price, or the mismatch is shown.", async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    test.fail(
      true,
      'gap: no reconciliation strip compares litres burned, price used and posted cost; only a pre-delivery estimate is shown; FR-01 makes the posted fuel cost exceed the delivered value of the litres burned, and FR-02 charges litres the tank never gave up',
    );
    await expect(office.getByText(/posted cost/i)).toBeVisible();
  });

  test('The reserve is either enforced by gating or clearly labelled as a recommended floor.', async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    // The card states that the engine enforces the reserve as a floor.
    await expect(
      office.getByText(
        /machine tank keeps its reserve as an unreachable floor/i,
      ),
    ).toBeVisible();
    // Results layer (stage 4): the reserve constant is consumed by the
    // dispatch gate, the burn floor and the refuel readout.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_machinery_status' },
      ]);
      expect(status.ok, 'the machinery status answers').toBe(true);
      expect(
        JSON.stringify(status),
        'the reserve is published per machine',
      ).toContain('"fuelReserveL":5');
    });
  });

  test("The litres input is bounded by the tank's free capacity, unit-labelled and defaulted; the tier is a radio group and the delivery day is read-only.", async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    test.fail(
      true,
      'gap: the delivery ladder is plain text, not an announced radio group; the refuel litres field has min/step/unit but no max from free capacity, and no delivery day is stated before ordering',
    );
    await expect(office.getByLabel(/litres/i)).toBeVisible();
  });

  test('The review shows litres, price, tier saving, delivery fee, total, cash after and delivery day; the receipt stage appears in-dialog after ordering.', async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    await expect(office.getByText('Delivery review')).toBeVisible();
    await expect(
      office.getByText(/the engine settles the delivered price/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the card shows a max litres line, tier ladder and rough cost, but no review block with tier saving or cash after and no in-dialog receipt after ordering',
    );
    await expect(office.getByText(/tier saving/i)).toBeVisible();
  });

  test('At 360 px the dialog stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with it open.', async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no refuel dialog with a tier radio group and bounded stepper, and 44 px targets are not enforced',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('radiogroup', { name: /tier/i }),
    ).toBeVisible();
  });

  test('A test names the gate: a dry tank pauses the order instead of dispatching it, and it resumes only after litres land.', async ({
    page,
  }) => {
    const office = await fuelDesk(page);
    test.fail(
      true,
      'gap: a dry tank cannot be provoked from Guided Farm, so neither the pause nor the resume can be observed; FR-02 and FR-03 mean the gate and the resume readout disagree even when it is provoked',
    );
    await expect(office.getByText(/resumes? only after (the )?litres/i)).toBeVisible();
  });
});
