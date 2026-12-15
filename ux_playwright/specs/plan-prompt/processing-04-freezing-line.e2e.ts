import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Freezing line - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Processing; "Build freezing line"
 * chore; Holdings -> Freezing line card with a throughput gauge; Inbox
 * "Freezer idle" / "Stock aging"; suggestion "You have 400 kg ready - freeze
 * it"; sale card.
 *
 * Analysis (Partially supported): the blast-freezer profile ($56,000, 300
 * kg/day, 97% yield, 180-day shelf, $15/kg) is published in the line catalogue
 * and the Shop card, and the Processing desk already carries a capacity gauge,
 * an idle-capacity nudge, a 30/7-day aging clock and a read-only sale panel,
 * but the batch dialog has no slider, no cost line and no receipt, the engine
 * ignores the typed quantity, and Guided Farm has no idle-freezer alert,
 * suggestion or tutorial.
 */
const prompt = loadPrompt('plan-prompt/processing-04-freezing-line.md');

/** Open the Processing desk, where the freezing line and batch wizard live. */
async function processing(page: Page) {
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Processing lines', { exact: true }),
  ).toBeVisible();
  return office;
}

/** The Shop's processing tab, where each line profile is priced. */
async function shopProcessing(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop).toBeVisible();
  await shop.getByRole('button', { name: 'processing', exact: true }).click();
  return shop;
}

/** One line's card in the Shop, scoped by its published label. */
function lineCard(shop: Locator, label: string): Locator {
  return shop.getByText(label, { exact: true }).locator('..');
}

/** Open the guided batch wizard from the desk. */
async function batchWizard(office: Locator) {
  await office.getByRole('button', { name: 'Guided batch' }).click();
  await expect(
    office.getByText('Processing batch', { exact: true }),
  ).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build, batch and sell frozen goods without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await expect(office.getByText(/No processing lines built/)).toBeVisible();
    test.fail(
      true,
      'gap: no freezing line is built and no produce lot exists, so the batch cannot be previewed or run and no frozen-goods sale card exists',
    );
    await batchWizard(office);
    await expect(office.getByText(/kg .*-> .*kg frozen/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('97% yield and 300 kg/day are visible before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const freezer = lineCard(shop, 'Blast freezer');
    await expect(freezer.getByText(/\$56,000/)).toBeVisible();
    await expect(freezer.getByText(/300 kg\/day/)).toBeVisible();
    await expect(freezer.getByText(/97% yield/)).toBeVisible();
    await expect(freezer.getByText(/180-day shelf/)).toBeVisible();
    await expect(freezer.getByText(/sells near \$15/)).toBeVisible();
  });

  test('Idle capacity is surfaced as an economic nudge.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    // The economic framing exists up front even before a line is built.
    await expect(
      lineCard(shop, 'Blast freezer').getByText(/Payback at full capacity/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no freezer line exists at the opening, so the "idle capacity costs you" nudge has no line card to sit on, and Guided Farm has no processing suggestion or Inbox card offering the next lot',
    );
    await expect(page.getByText(/idle capacity costs you/i)).toBeVisible();
  });

  test('The sale price is read-only and consistent.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no frozen lot exists to sell, so no read-only $15/kg price is shown anywhere in the desk',
    );
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.getByText(/\$15(\.00)?\/kg/).first()).toBeVisible();
  });

  test('Spoilage is warned and reported.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no frozen batch exists, so there is no 180-day aging warning (amber 30 / red 7, kg at risk) and no spoilage report with kg and value',
    );
    await expect(page.getByText(/days to expiry/i).first()).toBeVisible();
    await expect(page.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Quality carries through.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the preview uses the line profile only and the output grade is never compared with the input grade, so no quality is carried from a raw lot into a frozen lot',
    );
    await expect(page.getByText(/quality carried/i)).toBeVisible();
  });

  test('NAV counts line and stock once.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no freezing line or frozen stock exists, and no desk shows a processing NAV contribution, let alone counted once',
    );
    await expect(page.getByText(/NAV/).first()).toBeVisible();
  });

  test('Failures are specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no freezing failure can be triggered, and CAPACITY_EXCEEDED reads as an owner-hours sentence while expired and duplicate product codes have no player text at all',
    );
    await expect(page.getByText(/no double mint/i)).toBeVisible();
  });

  test('The batch dialog shows raw lot, kg in, kg out, shelf date, estimated gross and cash effect before confirm, with the gross labelled "estimate".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    await expect(
      office.getByText('Pick the lot, batch or product to process.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot exists to preview - the batch dialog computes no kg in, kg out, shelf date, estimated gross or cash effect, and the cost line only says it is posted by the engine',
    );
    await expect(office.getByText(/kg out/i)).toBeVisible();
    await expect(office.getByText(/cash (effect|after)/i)).toBeVisible();
  });

  test("The batch kg is whole, bounded by the lot and today's 300 kg/day, unit-labelled, and defaulted; the $15/kg price is read-only text.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      "gap: batch kg is capped only by the inventory lot, never by today's 300 kg/day, and `process_value_added_batch` takes no quantity, so the typed kg is discarded; the $15/kg price is not shown in the dialog",
    );
    await expect(
      office.getByRole('spinbutton', { name: 'Batch quantity' }),
    ).toBeVisible();
  });

  test('The line card, batch dialog and sale receipt share one shell and end in an in-dialog receipt with a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: the wizard closes into a separate action dialog, so no receipt ends in the same shell with a next step such as "Start another"',
    );
    await expect(
      office.getByRole('button', { name: 'Start another' }),
    ).toBeVisible();
  });

  test('At 360 px the batch dialog has no horizontal overflow, targets are 44 px, axe is clean, and a test names the 97% in/out preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: no batch can be previewed to show the 97% in/out line, so the named preview cannot exist',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/97%/)).toBeVisible();
  });

  test('A disabled lot in the picker shows its reason and a missing grade or shelf date reads "not graded" / "unknown", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    await expect(
      office.getByText('Pick the lot, batch or product to process.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot rows exist at all, so a disabled row never states a reason and a missing grade or shelf date has no readout',
    );
    await expect(office.getByText(/not graded/i).first()).toBeVisible();
  });
});
