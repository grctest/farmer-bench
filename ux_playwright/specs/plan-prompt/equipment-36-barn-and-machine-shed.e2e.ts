import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Barn and machine shed - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Farmstead card "Barn" and "Machine shed";
 * Plan-queue "Build/repair"; Inbox storm alerts; journal; Holdings structures
 * list; suggestion "Storm coming - protect the shed".
 *
 * Analysis (Partially supported): the engine has real barn and shed assets with
 * capacity, condition, storm and flood damage, a 20-head barn failure penalty,
 * housing and lay-up gates, repair and sale, but the dashboard exposes them
 * only as generic structure rows in the flood path or the storage list, with no
 * farmstead card, no housing consequence note, no stored-machine list and no
 * build/repair/sale flow on one surface.
 *
 * Results (prompt_results/entity-readiness/equipment/barn-and-machine-shed):
 * partially functional - 4 medium (BS-01, BS-02, BS-03, BS-04), 1 low (BS-05),
 * 0 high; the 40% storm cap, 15% flood exposure, 20-head move-time gate,
 * shelter credit and condition-driven sale are live, but a failed barn has no
 * ongoing effect on a housed herd (BS-03) and the two failed-barn seams are
 * combined with Math.max (BS-04).
 */
const prompt = loadPrompt('plan-prompt/equipment-36-barn-and-machine-shed.md');

/** Open the Storage desk and wait for its structure list. */
async function storage(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

/** Open the first structure's detail inside the Storage desk. */
async function firstStructure(page: Page): Promise<Locator> {
  const office = await storage(page);
  await office
    .getByRole('button', { name: /Inspect structure/ })
    .first()
    .click();
  await expect(
    office.getByRole('region', { name: /Structure detail/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build, house, lay up, repair and sell without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Barn', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the structures list is read-only - no build, house, lay up, repair or sell flow is offered on one surface',
    );
    await expect(
      office.getByRole('region', { name: 'Farmstead structures' }),
    ).toBeVisible();
  });

  test('Barn and shed are distinct assets with distinct roles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Barn', { exact: true }).first()).toBeVisible();
    await expect(
      office.getByText('Machine shed', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: barn and shed are separate rows, but nothing states their roles (animal housing versus machine cover)',
    );
    await expect(
      office.getByText(/animal housing|houses livestock/i).first(),
    ).toBeVisible();
  });

  test('The 20-head failure loss is visible and consequential.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no consequence note says what a barn failure costs in housing head - failedBarns and the reduced capacity only appear in a refusal payload (results: BS-03 Medium - a barn failing under an already-housed herd evicts nothing and flags nothing)',
    );
    await expect(
      office.getByText(/housing capacity reduced by 20 head/i),
    ).toBeVisible();
  });

  test('Storm damage respects the 40% cap and flood exposure the 15% level.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Storm damage', { exact: true })).toBeVisible();
    await expect(
      office.getByText('Flood protection', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storm damage and flood exposure are read-out rows; the 40% storm cap and 15% flood level exist only as engine constants and are never stated (results stage 4: both caps are enforced in the damage math)',
    );
    await expect(office.getByText(/40% cap/i)).toBeVisible();
    await expect(office.getByText(/15%/).first()).toBeVisible();
  });

  test('Covered machinery weathers better than uncovered.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Workshop')).toBeVisible();
    test.fail(
      true,
      'gap: no stored-machine list pairs cover state with a condition trend - the cold-exposure comparator is published by the engine and rendered nowhere (results: BS-01 Medium - a bare laidUp stamp with no shed reference is spared indefinitely)',
    );
    await expect(office.getByText(/extra winter wear/i)).toBeVisible();
  });

  test('Partial repair is honest; storm damage clears only at full condition.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no repair dialog exists, so partial versus full repair and the storm-damage clearing rule are not stated (results stage 7: storm damage is zeroed only at condition 100)',
    );
    await expect(
      office.getByText(/storm damage remains until full repair/i),
    ).toBeVisible();
  });

  test('Resale prices actual condition and removes the asset.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: condition is shown, but there is no resale quote or sale action that removes the structure - sell_structure is a specialist tool with no card (results: BS-02 Medium - opening NAV anchors exceed the cash realisation)',
    );
    await expect(
      office.getByRole('region', { name: 'Structure sale receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay a storm/repair year.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a storm and repair year',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw structure or machine id appears; herds, machines and structures are picked with names and current state.', async ({
    page,
  }) => {
    await startFarm(page);
    await storage(page);
    test.fail(
      true,
      'gap: structure rows lead with raw ids (machine_shed, grain_bin_hopper), and no herd, machine or structure picker presents names with current state',
    );
    await noEngineIds(page);
  });

  test('Head count is bounded by capacity and the exact overflow is shown before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/free$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no housing form exists with a head stepper, so nothing is bounded and no overflow is shown (results: BS-04 Medium - the two failed-barn seams are combined with Math.max, so two failed barns remove 20 head instead of 40)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('The repair dialog prices partial and full separately and says on each whether storm damage clears.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no repair dialog with separate partial and full quotes and a storm-damage note on each',
    );
    await expect(
      office.getByRole('region', { name: 'Repair quote' }),
    ).toBeVisible();
  });

  test('The repair and sale dialogs end in a receipt with condition before/after, cost and NAV change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no repair or sale dialog exists, so no receipt with condition before/after, cost and NAV change is produced',
    );
    await expect(
      office.getByRole('region', { name: 'Repair receipt' }),
    ).toBeVisible();
  });

  test('A test asserts a barn at capacity refuses one more head and the message names the exact count.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Barn', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no housing action to overfill, and no refusal message naming the exact head count (results stage 2: the move-time gate does refuse with HOUSING_FULL and the reduced figure)',
    );
    await expect(office.getByText(/Barn holds .* head/i)).toBeVisible();
  });
});
