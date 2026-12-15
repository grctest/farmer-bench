import type { Locator, Page } from '@playwright/test';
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
 * Made once, used once - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Processing card on the enterprise desk
 * (source lot, line, expected output, capacity today); the Inventory drawer;
 * the sale flow's lot picker; the journal.
 *
 * Analysis (Partially supported): the Processing desk has a bounded batch
 * wizard with an estimate preview, a capacity planner and a read-only sale
 * panel, but there is no reconciliation strip, no residue filter or cleanup,
 * and the lot picker does not mark consumed lots.
 */
const prompt = loadPrompt('extra-prompts/interaction/09-output-feeds-enterprise-farmer.md');

/** The Processing desk with its lines and guided batch entry point. */
async function processingDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Processing lines').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Processing a batch decreases the source lot by the consumed quantity exactly once and creates one output lot.', async ({
    page,
  }) => {
    const office = await processingDesk(page);
    // Real engine counts are shown for records and finished lots.
    await expect(office.getByText(/Processing records: \d+/)).toBeVisible();
    await expect(office.getByText(/Finished lots: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the desk lists line capacity and batches, but never puts the source lot decrement and the output lot creation side by side, so a double-mint would be invisible',
    );
    await expect(office.getByText(/source lot .* after|output lot created/i)).toBeVisible();
  });

  test('A consumed source lot cannot be sold again as raw product, and a processed lot cannot be reprocessed as its source.', async ({
    page,
  }) => {
    const office = await processingDesk(page);
    await office.getByRole('button', { name: 'Guided batch' }).click();
    await expect(office.getByText('Processing batch')).toBeVisible();
    test.fail(
      true,
      'gap: no sale picker or batch form marks a consumed lot unavailable - the lot step lists every matching record without reading a status, so a consumed source can be selected and fails only at submit',
    );
    await expect(office.getByText(/used in a batch on day/i)).toBeVisible();
  });

  test('No zero-quantity lot remains sellable or blocks a sale; any residue is flagged with a cleanup action.', async ({
    page,
  }) => {
    await processingDesk(page);
    test.fail(
      true,
      'gap: there is no residue flag or cleanup action for zero-quantity lots; empty lots are only named in the planner leftovers and the inventory drawer is a plain record list',
    );
    await expect(
      page.getByRole('button', { name: /clean up/i }),
    ).toBeVisible();
  });

  test('The reconciliation strip shows source in, product out and cash/cost posted from engine values.', async ({
    page,
  }) => {
    const office = await processingDesk(page);
    await expect(office.getByText(/Inventory value:/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no reconciliation strip; batches carry sourceLotId, processedKg, outputLotId and outputQuantity, yet the desk never puts source in, product out and cash posted side by side with a Match/Mismatch verdict',
    );
    await expect(office.getByText(/Product out/i)).toBeVisible();
  });

  test("The batch quantity is bounded by the lot and today's capacity, unit-labelled and defaulted, and the lot is a picker that marks consumed lots unavailable with a reason.", async ({
    page,
  }) => {
    const office = await processingDesk(page);
    await office.getByRole('button', { name: 'Guided batch' }).click();
    // The guided flow is named and its steps are readable in plain words,
    // including a bounded Quantity step.
    await expect(office.getByText('Processing batch')).toBeVisible();
    const steps = office.getByRole('list', { name: 'Steps' });
    await expect(steps.getByText('Quantity')).toBeVisible();
    test.fail(
      true,
      'gap: the quantity field is bounded and unit-labelled, but process_value_added_batch takes no quantity (the engine consumes up to capacity), and the lot picker never marks a consumed lot unavailable with a reason',
    );
    await expect(office.getByText(/used in a batch on day/i)).toBeVisible();
  });

  test('The review step shows source before -> after, product out labelled estimate, cost and shelf life; the receipt stage appears in-dialog with the filled reconciliation strip.', async ({
    page,
  }) => {
    const office = await processingDesk(page);
    await office.getByRole('button', { name: 'Guided batch' }).click();
    await expect(office.getByText('Processing batch')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard preview is labelled estimate, but there is no source before -> after block, no cost line and no receipt stage with a filled reconciliation strip',
    );
    await expect(
      office.getByText(/before -> after|before → after/i),
    ).toBeVisible();
  });

  test('At 360 px the strip stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues on the card and the sale flow.', async ({
    page,
  }) => {
    await processingDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no reconciliation strip to stack, and 44 px targets are not enforced on lot rows or confirm buttons',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('region', { name: /reconciliation/i }),
    ).toBeVisible();
  });

  test('A test names the invariant: one process call decrements the source exactly once and creates exactly one product lot, and reprocessing the source fails.', async ({
    page,
  }) => {
    await processingDesk(page);
    test.fail(
      true,
      'gap: a fresh farm has no raw lot or processing line to run the invariant against, and no UI scenario creates one',
    );
    await expect(
      page.getByText(/reprocessing the source fails/i),
    ).toBeVisible();
  });
});
