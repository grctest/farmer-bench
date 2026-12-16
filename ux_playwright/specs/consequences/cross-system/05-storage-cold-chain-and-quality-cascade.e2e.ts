import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Storage, cold chain and quality cascade - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Storage desk with bin, cooler, tank and
 * drum views; the lot drawer; the milk tank card; the postharvest line; the
 * market sale gate.
 *
 * Analysis (Partially supported): the Storage desk already gives each lot a
 * passport, structure capacity gauges and heating/wet/hold flags, and the
 * market path quotes the lot with an itemized estimate and a shared sale gate;
 * but the clock is a number without a horizon, and there is no dryer queue,
 * cooler-room panel, shelf-life meter, outlet matrix, drying receipt or year
 * memory for a lot.
 *
 * Results (prompt_results/consequences/cross-system/05-storage-cold-chain-and-quality-cascade):
 * gates 10/10 pass; findings 1 medium (F1), 2 low (F2, F3).
 */
const prompt = loadPrompt('consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md');

/** The Storage desk with the first record selected, when one exists. */
async function storage(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage records', { exact: true })).toBeVisible();
  const first = office.locator('ul button').first();
  if ((await first.count()) > 0) await first.click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every lot shows grade, moisture or temperature, hold, source and age.', async ({
    page,
  }) => {
    const office = await storage(page);
    // The lot passport panel is the real per-lot surface.
    await expect(office.getByText('Lot passport', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the passport rows carry no hold, source herd or stored day together with grade and moisture - StorageLotView has no holdReason, sourceHerdId or storedDay',
    );
    await expect(office.getByText(/shelf life/i)).toBeVisible();
    await expect(office.getByText(/source/i).first()).toBeVisible();
    await expect(office.getByText(/age|stored/i).first()).toBeVisible();
  });

  test('The wet clock never resets without a real drying action.', async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: the wet clock is only a per-lot cell with wet hours/limit in the at-risk table; no card shows it persisting across a day without drying, and no second-run statement exists - clearWetClockIfDry only clears once the lot is actually dry',
    );
    await expect(office.getByText(/wet clock/i)).toBeVisible();
    await expect(office.getByText(/heat damage/i).first()).toBeVisible();
  });

  test('Every outlet applies the same grade, hold and unit truth.', async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: the Storage desk has no outlet matrix, so no outlet is compared against the same grade, hold and unit',
    );
    await expect(office.getByRole('region', { name: /outlet/i })).toBeVisible();
  });

  test('A non-bushel lot cannot be sold through a bushel outlet.', async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: no outlet picker is filtered by the lot unit; a bunch lot is never stopped before a bushel outlet with the valid outlet named - the engine does refuse NON_BUSHEL_LOT at spot, elevator, futures and insurance',
    );
    await expect(office.getByText(/bushel outlet/i)).toBeVisible();
  });

  test('Drying and settlement are once-only under retry.', async ({ page }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: no drying receipt shows that a second run will not restore the lost grade - there is no dryer queue and no duplicate-drying message, although the engine stamps heatDamageApplied so a retry cannot double-haircut',
    );
    await expect(office.getByText(/already dried/i)).toBeVisible();
  });

  test('Grade, hold and residue follow lot splits across the year boundary.', async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: no lot split or year-boundary carryover of grade, hold or residue is shown - desks.carryover is unknown and flattened generically, while gate 5 confirms a split copies quality/heat/hold fields',
    );
    await expect(office.getByText(/lot split/i)).toBeVisible();
    await expect(office.getByText(/residue/i).first()).toBeVisible();
  });

  test("Storage, room and outlet fields are pickers over the farm's own entities; no raw bin, room or outlet id is typed.", async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: the storage quick actions use generic property inputs and no room or outlet picker is offered',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet|room|bin/i }),
    ).toBeVisible();
  });

  test("Target moisture is bounded to the product's safe band and defaults to it, with current moisture shown beside the target.", async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: no lot card pairs the current moisture with a bounded target moisture; the moisture judgement is a UI-side flat 15% band, not the engine safe band (safeStorageMoisture)',
    );
    await expect(office.getByText(/target moisture/i)).toBeVisible();
    await expect(office.getByText(/safe band/i).first()).toBeVisible();
  });

  test('The dry or cool dialog shows cost, time, expected grade and residual loss before confirm, and the same lines on its receipt.', async ({
    page,
  }) => {
    const office = await storage(page);
    test.fail(
      true,
      'gap: no dry or cool dialog previews cost, time, expected grade and residual loss - dry-grain opens a generic form with a dry-run digest only',
    );
    await expect(office.getByText(/expected grade|residual loss/i)).toBeVisible();
  });

  test('The lot drawer and outlet matrix fit 360 px without horizontal overflow, and dry, cool and sell are 44 px targets.', async ({
    page,
  }) => {
    const office = await storage(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'the outlet matrix does not exist, so its 360 px layout and 44 px targets cannot be verified',
    );
    await expect(office.getByText(/outlet matrix/i)).toBeVisible();
  });

  test('Axe reports no serious or critical violations with the lot drawer open.', async ({
    page,
  }) => {
    await storage(page);
    await axeClean(page, { dialog: true });
  });
});
