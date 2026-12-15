import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Grain dryer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Dryer card in Holdings; Plan-queue chore "Dry
 * grain"; harvest unload prompt "Too wet - dry?"; Inbox batch report; journal;
 * suggestion "Holding clock is running - start a batch".
 *
 * Analysis (Partially supported): the engine has a full dryer authority
 * (capacity-limited batch plans, metered fuel, heat-damage share, a persisted
 * batch queue and a Night controller), but the dashboard shows the dryer as a
 * passive label/value card with a stale "batch queue is not persisted" note and
 * offers drying through a generic manage_storage form with no planner, no
 * moisture gauge, no temperature risk readout and no commercial comparison.
 */
const prompt = loadPrompt('plan-prompt/equipment-35-grain-dryer.md');

/** Open the Equipment desk, where the grain dryer card lives. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** Open the Storage desk, where the bins and lot passports live. */
async function storage(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can plan, run and store a batch without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    await expect(office.getByText('Throughput')).toBeVisible();
    test.fail(
      true,
      'gap: the dryer card is a spec sheet - no batch planner, start or store flow exists, and drying only opens the generic manage_storage form',
    );
    await expect(
      office.getByRole('region', { name: 'Dryer batch planner' }),
    ).toBeVisible();
  });

  test('Provisional versus calibrated fuel rates are clearly distinguished.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fuel rate')).toBeVisible();
    test.fail(
      true,
      'gap: only the raw fuelLitresPerBu is shown - no provisional badge and no calibrated 0.018-0.022 band appears',
    );
    await expect(office.getByText(/provisional/i).first()).toBeVisible();
  });

  test('The planner shows hours, fuel and cost before starting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no planner to show estimated hours, fuel or cost before a batch starts - planDryerBatch is never surfaced',
    );
    await expect(office.getByText(/estimated hours/i)).toBeVisible();
  });

  test('Heat-damage risk is visible before and after a batch.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no heat-damage risk meter is shown before a batch, and no damage line after one - drying air temperature is engine-owned and the caller value is disclosed as ignored',
    );
    await expect(office.getByText(/heat damage/i)).toBeVisible();
  });

  test('Commercial drying is a real comparison.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no commercial drying fee is quoted or compared with the home cost anywhere - the elevator fee appears only inside the sale ticket, after drying and hauling are sunk',
    );
    await expect(
      office.getByRole('region', { name: 'Commercial comparison' }),
    ).toBeVisible();
  });

  test('Wet holding and mycotoxin risk are visible.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: wetHoldingHours and mycotoxinRiskIndex stay on the lot view, not on the dryer card or the dry dialog where the batch is decided',
    );
    await expect(office.getByText(/mycotoxin risk/i)).toBeVisible();
  });

  test('Out-of-fuel and overheat states are recoverable and honest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fuel rate')).toBeVisible();
    test.fail(
      true,
      'gap: no batch runs, so no out-of-fuel pause or overheat state with a recovery action can be shown',
    );
    await expect(office.getByText(/batch paused - no fuel/i)).toBeVisible();
  });

  test('The fuel ledger line matches the batch report.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no fuel ledger line and no batch report exist to reconcile',
    );
    await expect(office.getByText(/fuel used/i)).toBeVisible();
  });

  test('Repair and disposal are reachable and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await office
      .getByRole('button', { name: /Inspect structure/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: /Structure detail/ }),
    ).toBeVisible();
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: a structure shows condition and quick actions, but no dryer repair or disposal flow settles once with a receipt',
    );
    await expect(
      office.getByRole('region', { name: 'Dryer workshop' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the batch decision and its cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a drying batch decision or its cost',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw lot, dryer or bin id appears; the lot and destination are picked with human labels and current state.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    test.fail(
      true,
      'gap: structure rows and the dryer Asset line print raw ids in mono, and there is no lot or destination picker with human labels and current state',
    );
    await noEngineIds(page);
  });

  test('Target moisture is bounded to the safe band and defaults to it; wet bushels default from the lot and points, hours, fuel and cost are derived with units.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no target-moisture control exists to bound or default, and wet bushels, points, hours, fuel and cost are never derived in the UI',
    );
    await expect(
      office.getByRole('spinbutton', { name: /target moisture/i }),
    ).toBeVisible();
  });

  test('The heat-damage risk at the chosen temperature is shown in words beside the slider before Start.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no temperature slider and no heat-damage risk sentence beside one',
    );
    await expect(
      office.getByRole('slider', { name: /temperature/i }),
    ).toBeVisible();
  });

  test('The batch ends in an in-dialog receipt with moisture before/after, fuel, grade, damage and the commercial comparison.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Grain dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no batch can run, so no in-dialog receipt with moisture before/after, fuel, grade, damage and the commercial comparison exists',
    );
    await expect(
      office.getByRole('region', { name: 'Batch receipt' }),
    ).toBeVisible();
  });

  test('A test asserts a stopped batch never marks the lot as dry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no batch can start or stop, so the "stopped is not dry" claim cannot be exercised on the desk',
    );
    await expect(office.getByText(/not claimed dry/i)).toBeVisible();
  });
});
