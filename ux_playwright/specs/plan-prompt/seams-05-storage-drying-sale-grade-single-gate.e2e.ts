import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Storage, drying and sale-grade chain - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Storage card in Holdings with bin fill and
 * risk; a Harvest hand-off card ("12% too wet for safe storage"); a "Dry this
 * lot" suggestion; a sale warning when a lot is heating.
 *
 * Analysis (Partially supported): the Storage desk already carries bin and lot
 * passports, moisture, temperature, grade, heating and sample-grade flags and a
 * shared sale gate, and the sale wizard shows a line-item estimate before
 * dispatch; but drying is a one-click generic action with no lot, target or
 * preview, the pre-sale gate never reads the heating quarantine or a lien, and
 * the persisted settlement receipt is a single net figure.
 *
 * Results (prompt_results/entity-readiness/seams/storage-drying-sale-grade-single-gate):
 * partially ready (Partially functional); findings 1 high, 0 medium, 1 low -
 * F1 settle_specialty_contract bypasses effectiveGradeForLot and the
 * hold/quarantine gate, F2 the already-paid drying fee is credited only at the
 * elevator outlet.
 */
const prompt = loadPrompt('plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md');

/** Open a tool from the "All farm tools" index, searched by its tool name. */
async function openTool(page: Page, needle: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill(needle);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

/** Open the Storage desk in the Farm Office. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can dry a wet lot and sell it at the improved grade without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'manage_storage');
    await expect(action.getByLabel('Target moisture')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) and stage-03 - drying is a blind button: the catalog entry fixes action dry_batch and exposes no lot, hours or bin, the dialog has no grade readout or projected grade, and there is no path from the drying receipt to a sale at the improved grade; the specialty outlet would not even apply the improved persisted grade',
    );
    await expect(action.getByText(/grade/i).first()).toBeVisible();
  });

  test('Every sale outlet shows the same persisted grade and moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High, Effective: Fail) - no shared grade badge is rendered on any outlet: grade lives in the ticket subtitle of one sale wizard, and settle_specialty_contract prices lot.grade directly without effectiveGradeForLot, so spot, elevator and contract screens cannot be compared side by side',
    );
    await expect(office.getByText(/source: stored lot/i).first()).toBeVisible();
  });

  test('A heating lot is blocked at every outlet with the same reason and fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - the storage desk knows siloHeatingRisk but the saleable-lot projection has no heating field and grainSaleGate checks only contract, PHI, traceability, moisture, sample grade and buyer test; the specialty outlet runs no hold/quarantine/traceability/residue check at all, so a player can walk from an amber bin to a sale screen with no warning',
    );
    await expect(
      office.getByText(/cannot be sold at any outlet/i),
    ).toBeVisible();
  });

  test('Drying previews fuel, time and cost, and charges once.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'manage_storage');
    await expect(action.getByLabel('Target moisture')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 - the drying dialog previews no fuel, time, cost or cash after: planDryerBatch and dryGrainLot compute the bounded moisture reduction, fee and heat damage, and the fee and fuel are charged once per batch id behind dryerBatchFeeOnceKey/dryerBatchOnceKey, but nothing is shown before the pass and the batch id is persisted with no surface (NO_DRYER_FUEL names refuel_dryer)',
    );
    await expect(action.getByText(/fuel/i).first()).toBeVisible();
  });

  test('Mixing previews the blended moisture before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 (Effective: Pass) - no mixing preview exists on the bin card: binMixingDecision already derives the spread from persisted lots and refuses BIN_MOISTURE_SPREAD beyond BIN_MOISTURE_SPREAD_LIMIT_PCT = 2 or BIN_HANDLING_CLASS_MISMATCH, but bin mixing dockage appears only after the fact in the sale estimate (sale-estimate.ts:126-133), never as a weighted moisture blend before commit',
    );
    await expect(office.getByText(/blended moisture/i).first()).toBeVisible();
  });

  test('A sample or low-grade lot cannot be relabelled to a better price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) and stage-04 - the desk names a sample grade only as a risk flag; no sale surface refuses a relabel with the stored grade, and the specialty outlet never applies the shared sample-grade gate, so a heating/chilled/held lot can settle there at its persisted grade',
    );
    await expect(
      office.getByText(/prices the stored grade, not a new label/i),
    ).toBeVisible();
  });

  test('The settlement ticket itemises how the net price was reached.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: stage-05 - the persisted receipt is a single net figure (market-depth.tsx:548-625) - no moisture dockage, grade discount, handling or freight line is rendered anywhere in the storage surface, although buildSettlementTicket already itemises lines that sum exactly to net and the elevator reconciles the ticket against posted cash',
    );
    await expect(office.getByText(/moisture dockage/i).first()).toBeVisible();
  });

  test('Lot value, drying cost and NAV reconcile and survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The desk does publish the total stored value.
    await expect(office.getByText(/Value: \$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage-02 and stage-05 - no lot value is reconciled against drying cost or NAV beside the bins (both live in generic finance NAV buckets, finance-desk.tsx:1436-1470) and no year-boundary carryover of a lot is shown; the lot does persist with an absolute year ordinal and NAV sums each lot valueCents once',
    );
    await expect(office.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or internal lot id appears on the storage, drying or sale surface; the lot is named by crop and bin.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'manage_storage');
    await expect(action.getByLabel('Grain lot')).toBeVisible();
    test.fail(
      true,
      'gap: no stored lot exists, and the lot is never named by crop and bin - the picker has no crop/bin naming and the storage records print ids in mono',
    );
    await expect(
      action.getByLabel('Grain lot').locator('option').nth(1),
    ).toContainText(/(corn|soybean|wheat|oats|barley).*(bin)|bin.*(corn|soybean|wheat|oats|barley)/i);
  });

  test('Target moisture is bounded, unit-labelled and defaulted, and the preview shows the one-pass limit before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'manage_storage');
    const target = action.getByLabel('Target moisture');
    await expect(target).toBeVisible();
    await expect(target).toHaveValue('15');
    await expect(target).toHaveAttribute('min', '8');
    await expect(target).toHaveAttribute('max', '25');
    test.fail(
      true,
      'gap: stage-03 - the target is bounded and defaulted, but the dialog never states the one-pass moisture limit or the second-pass cost before confirm: estimateDrying already bounds the reduction with dry-matter conservation and the overflow path returns CAPACITY_EXCEEDED with the blended wet remainder',
    );
    await expect(action.getByText(/one pass/i).first()).toBeVisible();
  });

  test('The same persisted grade and moisture appear on every outlet and in the ticket; any estimate is labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) and F2 (Low) - no shared grade badge or itemised ticket exists, so the same persisted grade cannot appear on two outlets and no estimate label is rendered; even the one ticket that exists is not priced by the same gate at the specialty outlet, and the on-farm drying fee is credited only at the elevator',
    );
    await expect(office.getByText(/grade badge/i).first()).toBeVisible();
  });

  test('The drying and sale receipts stay on their dialog with the ledger line visible there.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'manage_storage');
    await expect(action.getByLabel('Target moisture')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 - no drying run can be completed here, and no ledger line is rendered inside the dialog; the fee and fuel once keys would make a second pass a replay rather than a second charge',
    );
    await expect(action.getByText(/ledger/i).first()).toBeVisible();
  });

  test('A test names the single-gate behaviour: a heating lot is refused at every outlet with the same message, and a second drying pass cannot double-charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - no heating lot or second drying pass exists to exercise, nothing refuses a re-dry or names the single gate, and the single gate itself is not single: the specialty outlet bypasses it',
    );
    await expect(office.getByText(/already dried/i).first()).toBeVisible();
  });
});
