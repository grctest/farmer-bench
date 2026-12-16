import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower culls, compost and waste - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cull & Compost" card on the farmstead
 * map and a Cull Tray after each harvest; journal entries when a waste duty is
 * charged; a route dialog; a donation dialog; a waste ledger.
 *
 * Analysis (Partially supported): the Florist bench now renders a per-lot
 * Cull tray with a grade badge, bunches, market value, a last-disposal cost
 * and buttons that open prefilled lot actions, but flower culls still cannot
 * feed compost, there is no donation dialog, no waste-ledger amount, no route
 * dialog with a receipt, and no AI cockpit disposal view.
 *
 * Results (prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer):
 * works with findings; findings 0 high, 3 medium, 2 low - flower cull cannot be
 * composted (F1), there is no flower-cull waste duty (F2), cull routing depends
 * on where the cull grade is stored (F3), `expiredProductApplied` has no
 * production caller (F4) and the flower budget counts a missing grade as sound
 * (F5); `GRADE_DISCOUNTS` already covers the florist ladder including cull (F6).
 */
const prompt = loadPrompt('sales-prompts/60-flower-cull-compost-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can route cull flowers to compost or waste without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    // The compost hub is real, but the cull tray only exists after a flower
    // crop and is not on this farm; the route control is the generic dispose.
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/compost/i).first()).toBeVisible();
    const action = await openAction(page, 'dispose');
    await expect(action.getByLabel('Waste was collected')).toBeVisible();
    test.fail(
      true,
      'gap: the dispose action records a container-return collection and never touches a cull lot; there is no Route to compost control on a cull row, and the tray lives one layer down in the Processing desk',
    );
    await expect(
      page.getByRole('button', { name: /route to compost/i }),
    ).toBeVisible();
  });

  test('No sale tool offers cash for a cull flower lot, and an attempted sale is visibly refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No cull surface is reachable, and the disposal cost is never previewed.
    await expect(office.getByText(/disposal cost/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F3 (Medium) - the cull tray shows a market value chip, the one number a cull lot cannot earn, and an attempted sale is refused by a generic receipt that never states the 25c/bunch disposal cost; a stamped cull is blocked even on the dedicated cull channel',
    );
    await expect(office.getByText(/disposal cost/i).first()).toBeVisible();
  });

  test('Unsound flowers cannot be donated, and the block explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    // No donation dialog exists to disable an unsound row.
    await expect(
      page.getByRole('button', { name: /^donate/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no donation dialog - the donate tool is not exposed as a guided action, and a cull donation attempt would dispose at 25c a bunch with no visible block',
    );
    await expect(page.getByText(/cannot be donated/i)).toBeVisible();
  });

  test('Compost feedstock is debited from the cull lot and finished compost is bounded and visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Windrows are real: turns, cure, temperature, feedstock and finished kg.
    await expect(
      office.getByText(/Feedstock .* kg|No compost windrows/).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/finished .* kg|finished kg: not published until cured|No compost windrows/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - windrows draw stored manure feedstock only; buildCompostPile accepts no flower inventory lot, so flower cull cannot be routed in and no cull lot is ever debited',
    );
    await expect(office.getByText(/flower/i).first()).toBeVisible();
  });

  test('An unmanaged cull lot shows its pending waste cost before it is charged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The duty rows still say the amount is not published.
    await expect(office.getByText(/not published/i).first()).toBeVisible();
    await expect(office.getByText(/pending (waste )?(cost|duty)/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F2 (Medium) - WASTE_DUTY_KINDS has no flower-cull duty and the waste duty amount, due day and penalty are not published; "last disposal" is a past posting capped to the newest 12, so the same lot can show a cost or nothing',
    );
    await expect(office.getByText(/pending (waste )?(cost|duty)/i)).toBeVisible();
  });

  test('Disposal and donation results appear in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal exists and keeps turns and inbox entries.
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(page.getByRole('region', { name: /Journal inbox/ })).toBeVisible();
    test.fail(
      true,
      'gap: there is no route or donation result to inspect - the tray reconciles to no ledger and the receipt is the generic action receipt',
    );
    await expect(page.getByText(/windrow/i).first()).toBeVisible();
  });

  test('A failed route or blocked donation leaves cash, inventory and standing unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'dispose');
    // A collect_waste call has no lot and no failure surface tied to a cull.
    await expect(action.getByLabel('Waste was collected')).toBeVisible();
    test.fail(
      true,
      'gap: there is no lot-scoped route or donation attempt that could fail against a cull lot, so the unchanged-farm guarantee cannot be exercised or explained',
    );
    await expect(action.getByText(/nothing changed|no change/i)).toBeVisible();
  });

  test('No lot id, windrow id or tool name appears on the Cull Tray, donation dialog or waste ledger; lots and windrows are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    // Windrow cards lead with the raw windrow id in mono.
    await expect(
      page.getByText(/^COMPOST-\d+|No compost windrows/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: windrow cards print the raw windrow id in mono, and the tray prints raw tool names ("Next: sell_direct (cull buyer) or collect_waste") when no action is open',
    );
    await expect(page.getByText(/^COMPOST-\d+/)).toHaveCount(0);
  });

  test('The disposal cost and the composting alternative are shown on the route control before it is pressed, and the duty amount with its due day.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'dispose');
    // The route control carries no cost, no compost alternative and no duty.
    await expect(action.getByText(/compost/i)).toHaveCount(0);
    await expect(action.getByText(/due day/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the dispose form is a single "waste was collected" checkbox - no disposal cost, no composting alternative and no duty amount or due day are on it',
    );
    await expect(action.getByText(/compost/i)).toBeVisible();
    await expect(action.getByText(/due day/i)).toBeVisible();
  });

  test('A disabled donation row carries its reason in visible text, and a pending duty is labelled rather than shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Duties exist, but their amount is a "not published" row.
    await expect(office.getByText(/not published/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no donation row at all, and the pending duty is an unpublished row rather than a labelled amount with a due day',
    );
    await expect(office.getByText(/due day/i).first()).toBeVisible();
  });

  test('Routing ends in an in-dialog receipt that reconciles to the windrow card and the waste ledger, with "Route another lot".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'dispose');
    await action.getByRole('button', { name: 'Review' }).click();
    // The generic preview has no windrow or ledger lines.
    await expect(action.getByText(/windrow/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the receipt is the generic action receipt with at most four cents lines - no windrow state, no ledger reconciliation and no "Route another lot"',
    );
    await expect(
      action.getByRole('button', { name: /route another lot/i }),
    ).toBeVisible();
  });

  test('The tray-to-route flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // Route-like buttons are size="sm" (28 px), below the 44 px target.
    const short = await page
      .getByRole('dialog')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    test.fail(
      true,
      'gap: action and route buttons are size="sm" at 28 px, below the 44 px touch target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('A student can route cull flowers to compost or waste without reading JSON or a tool name. - Dispose is lot-scoped, and a test fails if it stops being so', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'dispose');
    // The dispose form takes no lot at all: it cannot be lot-scoped.
    await expect(action.getByLabel(/lot/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: collect_waste reads only a "collected" boolean - the Dispose button never targets the cull row\'s lot, so a lot-scoped assertion has nothing to bind to',
    );
    await expect(action.getByLabel(/lot/i)).toBeVisible();
  });
});
