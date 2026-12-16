import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Value-added processing + direct-marketing farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Processing desk with a "Today's run"
 * card, line cards, the cooler strip, the batch builder, the market stall and
 * the promise checklist; journal and inbox carry each batch and sale.
 *
 * Analysis (Partially supported): the processing spine is one of the strongest
 * surfaces in the dashboard (line cards with capacity and aging clocks, a
 * capacity planner, a guided batch wizard, the packhouse grade ladder and
 * shelf clocks, a lot inspector and a read-only sale panel), but the cooler
 * strip, promise checklist, comparable outlet cards and a processing-aware
 * year-end recap are missing, and the batch preview defers labour and energy to
 * "posted by the engine".
 *
 * Results (prompt_results/agent-readiness-v6/value-added-direct-marketing-farmer):
 * partially functional; findings 0 critical, 1 high, 0 medium, 0 low - the
 * processing stack is real, but VA-04 lets selling a line's structure recover
 * its capital while the line keeps processing; F10-01 is resolved (the sold
 * lot gate now blocks spoilage at every outlet).
 */
const prompt = loadPrompt('scenario-prompts/10-value-added-direct-marketing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A batch preview names the raw lot, kg consumed, expected finished kg, labor, energy, capacity and shelf-life date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    await expect(office.getByText('Line capacity planner', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: batchPreview computes kg and shelf life but prints "Cost: posted by the engine (labour + energy)" - labour and energy are never priced in the preview',
    );
    await expect(office.getByText(/expected finished/i)).toBeVisible();
    await expect(office.getByText(/shelf life/i)).toBeVisible();
  });

  test('The cooler shows days remaining for every finished lot, and a spoiled lot is visible with a reason and a disposal action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Packhouse', { exact: true }).first()).toBeVisible();
    await expect(office.getByText(/No graded lots in the cooler/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no single cooler strip sorted by shelf life and no Move-to-cooler verb - finished lots are split between the packhouse list and storage structures',
    );
    await expect(office.getByText(/days remaining|days left/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /dispose/i })).toBeVisible();
  });

  test('No sale outlet presents a spoiled or withdrawal-blocked lot as sellable, even if the outlet card is where the player first looks.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: outlet cards show no spoilage or withdrawal state before the ticket - the wizard offers channel buttons only after lot selection; F10-01 is resolved engine-side (finishedGoodSaleGate returns EXPIRED_PRODUCT and every outlet calls it), so only the display is missing',
    );
    await expect(office.getByText(/spoiled|withdrawal/i).first()).toBeVisible();
  });

  test('Direct and specialty outlets are compared on the same lot with engine prices and itemized fees.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Buyers & elevator' })).toBeVisible();
    test.fail(
      true,
      'gap: the buyer board shows per-buyer net estimates but the same finished lot is never shown side by side across direct, CSA, hub, specialty and spot with fees and capacity',
    );
    await expect(office.getByText(/direct/i).first()).toBeVisible();
    await expect(office.getByText(/specialty/i).first()).toBeVisible();
  });

  test('The promise checklist shows each specialty document with its due date and the delivery window it protects.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no promise checklist exists - identity preservation, cleanout, samples and delivery documents have no dated row and no link to the contract that needs them',
    );
    await expect(office.getByText(/delivery window/i)).toBeVisible();
  });

  test("A rejected batch preserves the player's inputs and consumes nothing.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: dialog validation keeps entered values, but no batch-specific duplicate-id or consumption receipt proves that a rejected batch consumed nothing; no DUPLICATE_BATCH code exists - duplicate output ids are prevented by the monotonic VAL-BATCH sequence and the active-batch cap (RECORD_CAP_EXCEEDED)',
    );
    await expect(office.getByText(/kept in the form|nothing was consumed/i)).toBeVisible();
  });

  test("A finished lot's provenance (source lots, line, batch id) is inspectable from the lot tile.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Packhouse', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: provenance lives in the line card oldest-batch inspector, not the lot tile - FinishedGoodView carries no batch or line id, so a second batch cannot be inspected, although the engine finished lots do carry provenance',
    );
    await expect(office.getByText(/provenance/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Processing desk; raw lots, lines, outlets and documents are pickers labelled by product, grade and channel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: raw lots, lines, outlets and documents are not pickers labelled by product, grade and channel',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/grade/i).first()).toBeVisible();
  });

  test('Every number (kg, batch size, yield, hours, kWh, shelf-life days, $) is bounded, unit-labelled and defaulted where safe; estimates (yield, premium) are marked and missing values are "not published".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Packhouse', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the batch builder does not bound or unit-label kg, yield, hours, kWh or $, and has no "not published" state for a missing engine value',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The batch builder shows the full deal - lot, kg, yield, cost, capacity, shelf life - before confirm, and every batch or sale ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Line capacity planner', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the wizard preview omits labour and energy cost and the capacity after the run, and batches end in the generic turn receipt',
    );
    await expect(office.getByText(/capacity remaining|capacity after/i)).toBeVisible();
  });

  test('With the batch builder open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the batch builder needs a raw lot and a built line, and a fresh farm has neither',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /batch/i })).toBeVisible();
  });

  test('A test names the guard: a batch larger than the lot is refused without consuming anything, and a spoiled lot is blocked at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Packhouse', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: neither the over-lot batch refusal nor the spoiled-lot block is rendered with the reason and a recovery action',
    );
    await expect(office.getByText(/more raw kg than the lot holds/i)).toBeVisible();
    await expect(office.getByText(/past its shelf life/i)).toBeVisible();
  });
});
