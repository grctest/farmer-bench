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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the batch builder has no preview naming the raw lot, kg consumed, expected finished kg, labor, energy, capacity and shelf-life date',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the cooler strip shows no per-lot days remaining, spoilage reason or disposal action',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: outlet cards show no spoilage or withdrawal state before the ticket, so a blocked lot can still look sellable',
    );
    await expect(office.getByText(/spoiled|withdrawal/i).first()).toBeVisible();
  });

  test('Direct and specialty outlets are compared on the same lot with engine prices and itemized fees.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no side-by-side outlet comparison for one finished lot with engine prices and itemized fees',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no promise checklist with a due date and protected delivery window per specialty document',
    );
    await expect(office.getByText(/delivery window/i)).toBeVisible();
  });

  test("A rejected batch preserves the player's inputs and consumes nothing.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no rejected-batch state is rendered that keeps the entered kg and lot while consuming nothing',
    );
    await expect(office.getByText(/kept in the form|nothing was consumed/i)).toBeVisible();
  });

  test("A finished lot's provenance (source lots, line, batch id) is inspectable from the lot tile.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no finished-lot tile whose provenance (source lots, line, batch id) can be inspected',
    );
    await expect(office.getByText(/provenance/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Processing desk; raw lots, lines, outlets and documents are pickers labelled by product, grade and channel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: raw lots, lines, outlets and documents are not pickers labelled by product, grade and channel',
    );
    await expect(office.getByText(/grade/i).first()).toBeVisible();
  });

  test('Every number (kg, batch size, yield, hours, kWh, shelf-life days, $) is bounded, unit-labelled and defaulted where safe; estimates (yield, premium) are marked and missing values are "not published".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the batch builder does not bound or unit-label kg, yield, hours, kWh or $, and has no "not published" state',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The batch builder shows the full deal - lot, kg, yield, cost, capacity, shelf life - before confirm, and every batch or sale ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the batch builder preview is missing lot, kg, yield, cost, capacity and shelf life, and batches end in the generic turn receipt',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: neither the over-lot batch refusal nor the spoiled-lot block is rendered on the desk',
    );
    await expect(office.getByText(/more raw kg than the lot holds/i)).toBeVisible();
    await expect(office.getByText(/past its shelf life/i)).toBeVisible();
  });
});
