import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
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
 *
 * Analysis (Partially supported): the Equipment desk already draws an honest
 * yard gauge, tier ladder, delivery estimate and machine reserve list from
 * published engine values, but there is no Fuel desk, delivery queue, burn
 * ledger or season fuel report, the yard-delivery path is unreachable from the
 * form (machine is required), and the tier ladder never shows the resulting
 * unit price per break.
 *
 * Results (prompt_results/agent-readiness-v6/fuel-logistics-farmer):
 * partially functional; findings 1 critical, 0 high, 1 medium, 2 low -
 * replenished diesel is ungraded and cannot be drawn (FG-1), refuel bypasses
 * supply-shock rationing (FG-2), two paths write cash from a field instead of
 * the ledger (FG-3), and delivered fuel has no grade disclosure or alert
 * (FG-4); the prior work-order price finding no longer reproduces.
 */
const prompt = loadPrompt('scenario-prompts/82-fuel-logistics-farmer.md');

/** The farm office with the Equipment desk open. */
async function equipmentDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every fuel price names its basis and the same basis reconciles across purchase, tank and work-order cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // The yard shows a quoted price and a delivery fee...
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    await expect(office.getByText(/\/L quoted/).first()).toBeVisible();
    // ...but purchase, tank and work-order cost are never reconciled.
    test.fail(
      true,
      'gap: prior F1 no longer reproduces (work-order burn, refuel and mix_tmr all call dieselQuoteCentsPerL), but no purchase, tank or work-order cost is shown on the same basis, there is no burn ledger to reconcile them, and FG-3 writes cash from a field in the refuel paths',
    );
    await expect(office.getByText(/burn ledger/i).first()).toBeVisible();
  });

  test('The yard gauge shows capacity and incoming litres, and the machine reserve is labelled; a yard floor appears only if enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // Capacity and the reserve rule are stated...
    await expect(office.getByText(/Yard tank \d+ \/ \d+ L/).first()).toBeVisible();
    await expect(office.getByText(/unreachable floor/).first()).toBeVisible();
    // ...but incoming litres are never shown.
    test.fail(
      true,
      'gap: the engine checks on-hand + pending incoming + requested against the 2,000 L capacity, but the gauge shows on-hand litres and capacity only, not incoming litres; the 5 L reserve is a prose sentence rather than a labelled per-machine reserve line, and no yard reserve floor exists to show',
    );
    await expect(office.getByText(/incoming/i).first()).toBeVisible();
  });

  test('The tier ladder shows the unit price at each break and the delivery fee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // The ladder and the delivery fee are published...
    await expect(office.getByText('Delivery ladder').first()).toBeVisible();
    await expect(office.getByText(/Delivery adds \d+¢\/L/).first()).toBeVisible();
    // ...but the ladder shows discount percentages, not the unit price.
    test.fail(
      true,
      'gap: each tier row shows "N% off" instead of the unit price at that break (500 L -> 2%, 1,000 L -> 5%, no stacking, plus the 15 c/L delivery fee), so the price per tier must be computed by the player',
    );
    await expect(office.getByText(/unit price/i).first()).toBeVisible();
  });

  test('A machine with no fuel tank is labelled, not silently exempt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the machine list only lists machines that have a tank; a machine without one is silently absent, and refuel refuses it with POWER_UNIT_REQUIRED instead of a labelled row',
    );
    await expect(office.getByText(/no fuel tank/i).first()).toBeVisible();
  });

  test('A delivery posts once and the tank matches the delivered litres, including a partial load.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: FG-1 (Critical) - there is no delivery queue, and although the morning delivery posts once with duplicate-lot protection, the delivered lot is created without a fuel grade, so refuel refuses to draw it and the tank can never match the load after the opening L-001 is gone',
    );
    await expect(
      office.getByRole('region', { name: /delivery queue/i }),
    ).toBeVisible();
  });

  test('A dry tank pauses work and recovery resumes the same order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/unreachable floor/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine pauses at the 5 L reserve and a refuel + reactivate resumes the same order, but no work order shows a dry-tank pause and there is no resume path - and after the opening lot the refuel draw fails (FG-1)',
    );
    await expect(
      office.getByRole('button', { name: /resume/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a future price, a shock end date - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: FG-2 (Medium) - there is no shock banner with a window, multiplier or inventory cover; the shock multiplier is live (floored at 1) and rations order_input diesel, but refuel/orderYardFuel never consult rationing',
    );
    await expect(
      office.getByRole('region', { name: /shock/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the fuel board or in the refuel dialog; every litre figure carries its unit and every price its basis.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // Litres carry their unit on the yard line...
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    // ...but machine rows lead with a raw machine id, and there is no refuel dialog.
    test.fail(
      true,
      'gap: machine tank rows print raw machine ids in mono and there is no refuel dialog to check for labelled machine choices; FG-4 also leaves the delivered lot grade undisclosed',
    );
    await expect(office.getByRole('dialog', { name: /refuel/i })).toBeVisible();
  });

  test('Litres are bounded by usable headroom with a default, grade defaults to the season, and the slider stops at the safe maximum with the reason stated.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: FG-1 (Critical) - there is no refuel dialog; the refuel action requires machineId, so neither litres bounds, a default, a grade default nor a safe-maximum reason exists, and a delivered lot has no persisted grade for the draw to use',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible();
  });

  test('The dialog shows current tank, incoming litres and cash before the order beside the new choice, and the deal - unit price, fee, total, tank after, cash after - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Delivery ladder/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel dialog - the delivery review is one estimated total with no itemized litres x unit price + fee, no cash-after line and no incoming litres (FG-3 also writes cash from a field rather than the ledger)',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('Every order ends in an in-dialog receipt with ordered vs delivered litres and `Do another`; a partial delivery reconciles its cash line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no order can be placed from the desk, so there is no receipt with ordered versus delivered litres, no "Do another" and no cash reconciliation; a rationed delivery would also need FG-2 fixed to be partial at all',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('Empty and not-measured tank states are worded differently; neither renders as a silent zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: every tank renders as a bare number, so an unmeasured tank reads as 0 L with no separate wording - empty and not-measured are indistinguishable',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The board and dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText(/Yard tank \d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel dialog to render at 360 px or axe-scan; only the Fuel card exists inside the office dialog',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('dialog', { name: /refuel/i })).toBeVisible();
  });

  test('A test names the behaviour: an order larger than the tank headroom is clamped with the reason, and a rationed delivery posts cash for delivered litres only.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // The delivery review already states the maximum and the tank after it...
    await expect(
      office
        .getByText(/Max .* L · tank after|Not published - no yard tank capacity/)
        .first(),
    ).toBeVisible();
    // ...but no order form enforces it and no rationed delivery reconciles cash.
    test.fail(
      true,
      'gap: FG-2 (Medium) - the maximum is a read-only line; there is no order form that clamps the litres with a reason, and no rationed delivery receipt reconciling cash to delivered litres, because refuel ignores the rationing that order_input applies',
    );
    await expect(office.getByText(/rationed/i).first()).toBeVisible();
  });
});
