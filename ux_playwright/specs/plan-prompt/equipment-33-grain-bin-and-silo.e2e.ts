import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Grain bin and silo - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Holdings storage card; Plan-queue chore "Prep
 * the bin"; field/harvest storage choice; Inbox storage alerts; journal;
 * suggestion "Your silo is heating - aerate today".
 *
 * Analysis (Partially supported): the storage desk is one of the richer desks
 * (structure status, fill gauges, prep freshness, lot passports, risk tables,
 * alerts), and the engine enforces prep, aeration, mixing and confined-space
 * entry, but the player-facing fill, aerate and entry flows are still generic
 * argument forms with no capacity bounds, mixing warning or safety checklist.
 */
const prompt = loadPrompt('plan-prompt/equipment-33-grain-bin-and-silo.md');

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
  test('A student can prep, fill, aerate and sell grain without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/Structures: \d+/).first()).toBeVisible();
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the Storage desk lists structures and lots only; there is no guided prep, fill, aerate or sell flow to complete the loop',
    );
    await expect(
      office.getByRole('region', { name: 'Bin workflow' }),
    ).toBeVisible();
  });

  test('Capacity, moisture and mixing are checked before grain moves.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    // Capacity and free bushels are published, with the vertical fill meter.
    await expect(office.getByText('Capacity', { exact: true })).toBeVisible();
    await expect(office.getByText('Free', { exact: true })).toBeVisible();
    await expect(office.getByRole('meter', { name: /^Fill / })).toBeVisible();
    test.fail(
      true,
      'gap: no fill or unload dialog checks capacity or moisture, and the two-point mixing warning is absent from the desk',
    );
    await expect(
      office.getByText(/wetter than the grain already in the bin/i),
    ).toBeVisible();
  });

  test('Prep freshness and its spoilage multipliers are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    // The prep badge is published as a freshness row.
    await expect(office.getByText('Prep freshness')).toBeVisible();
    test.fail(
      true,
      'gap: prep freshness shows as a per-structure badge only; the spoilage multiplier it drives is never printed',
    );
    await expect(office.getByText(/spoilage\s*[×x]\s*[\d.]+/i)).toBeVisible();
  });

  test('Wet holding, shrink, heating and mycotoxin progress visibly over nights.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows current risk flags, not nightly progression; no Night shrink, wet-holding day or mycotoxin line is rendered',
    );
    await expect(office.getByText(/Night shrink/i)).toBeVisible();
  });

  test("Unsafe bin entry is refused with each gate's status and a fix.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no bin-entry action or per-gate safety checklist (oxygen, crust, harness, standby observer) with fixes is rendered',
    );
    await expect(
      office.getByRole('region', { name: /Bin entry/ }),
    ).toBeVisible();
  });

  test('A failed structure raises spoilage on its contents.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    await expect(office.getByText(/Status is read from published flags/)).toBeVisible();
    test.fail(
      true,
      'gap: the status chip can read Failed, but no raised spoilage multiplier is shown on the lots inside a failed structure',
    );
    await expect(office.getByText(/spoilage step/i)).toBeVisible();
  });

  test('Storm/flood damage and protection are reachable.', async ({ page }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Storm damage', { exact: true })).toBeVisible();
    await expect(
      office.getByText('Flood protection', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storm damage and flood exposure are read-outs on the structure detail; no protection action or storm panel is reachable from the card',
    );
    await expect(
      office.getByRole('region', { name: 'Storm and flood protection' }),
    ).toBeVisible();
  });

  test('Repair clears storm damage only at full condition.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no repair quote separates condition repair from storm-damage clearing, and no line states when storm damage clears',
    );
    await expect(
      office.getByText(/storm damage clears only at (full|100%)/i),
    ).toBeVisible();
  });

  test('Stored grade reaches the sale price.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no stored lot shows its grade feeding a sale price, and the desk has no sale action',
    );
    await expect(office.getByText(/projected grade/i)).toBeVisible();
  });

  test('The AI cockpit can replay a storage year and show losses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a storage year or of its losses',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw bin or lot id appears; destinations are picked by name with free bushels, moisture and prep state.', async ({
    page,
  }) => {
    await startFarm(page);
    await storage(page);
    test.fail(
      true,
      'gap: structure rows print raw bin ids in mono, and there is no destination picker offering free bushels, moisture and prep state as a choice',
    );
    await noEngineIds(page);
  });

  test('Bushels are bounded by free capacity and the shortfall is shown, not silently trimmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/free$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: free capacity is displayed, but there is no bushels input to bound and no shortfall message when a load exceeds it',
    );
    await expect(office.getByText(/shortfall/i)).toBeVisible();
  });

  test('Every safety gate is a named red/green line with its fix, and entry stays refused until all pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no safety gate list exists, so no gate is named red or green with a fix and entry is never attempted',
    );
    await expect(office.getByText(/refused until all pass/i)).toBeVisible();
  });

  test('The fill and draw dialogs end in a receipt with bushels before/after, shrink and grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: there are no fill or draw dialogs, so no receipt with bushels before/after, shrink and grade exists',
    );
    await expect(
      office.getByRole('region', { name: /Fill receipt|Draw receipt/ }),
    ).toBeVisible();
  });

  test('A test asserts a wet lot into a dry bin raises the mixing warning before the load moves.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no wet-lot-into-dry-bin scenario can be set up - there is no fill dialog and no mixing warning to raise',
    );
    await expect(office.getByText(/mixing raises spoilage/i)).toBeVisible();
  });
});
