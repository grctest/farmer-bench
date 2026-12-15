import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Honey grade and buyer bands - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary harvest card, a Honey lot card
 * with grade badge, the Market board's "Honey buyers" card, and the Sell honey
 * dialog.
 *
 * Analysis (Partially supported): the Apiary desk shows honey kg, a stored
 * grade with loss, storage temperature and humidity, buyer standing and taint
 * grade, and the Credentials slice publishes the honey grade and buyer-band
 * premium; the engine grades honey A/B/C/processing with reasons, applies
 * storage quality, and defines per-band premiums and a buyer channel capacity.
 */
const prompt = loadPrompt('sales-prompts/20-honey-grade-buyer-bands-farmer.md');

/** The farm office with the Apiary desk open. */
async function apiaryDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Apiary desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A honey lot shows its grade, the reason and the price band it falls into.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    // The desk summarises the honey it holds, in kg.
    await expect(office.getByText(/Honey: \d+ kg/).first()).toBeVisible();
    test.fail(
      true,
      'gap: extracted honey is an inventory lot but the apiary desk shows only honey still in hives - no lot card with a grade badge, the honeyGrade reasons or a price band',
    );
    await expect(office.getByText(/price band/i)).toBeVisible();
  });

  test('The buyer board shows standing band, remaining capacity and any premium before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: buyer standing is a bare string on a hive and the band table and capacity constant have no projection - no buyer board shows band, remaining capacity or premium',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing band/i)).toBeVisible();
    await expect(office.getByText(/remaining capacity/i)).toBeVisible();
  });

  test('The quoted net price equals the cash posted in the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: there is no honey quote and receipt pair to compare - honey sells through the generic product sale with no premium line',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/posted cash/i)).toBeVisible();
  });

  test('A premium shown on a buyer card appears as a receipt line item, or is not shown at all.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: no buyer premium chip exists for honey and the receipt has no premium line, so a promised premium can never be checked against what was paid',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/premium chip/i)).toBeVisible();
  });

  test("A sale larger than a buyer's capacity is blocked with a split suggestion.", async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: buyer capacity is not tracked or shown, so an oversized honey sale is neither blocked nor offered a split',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/split the lot/i)).toBeVisible();
  });

  test('Splitting one lot across buyers produces separate receipts that add up to the quantity sold.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: there is no split-across-buyers flow - one action sells one lot, so no stacked receipts exist to add up',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/split across buyers/i)).toBeVisible();
  });

  test('Standing changes only from real sale outcomes and is visible on the buyer card.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: standing is a hive readout only - no buyer card shows a standing change after a sale, and the receipt does not report it',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing change/i)).toBeVisible();
  });

  test('The player cannot type a price anywhere in the honey sale flow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The guided sale never offers a price input - the engine prices the lot.
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
      'no price can be typed into the sale form',
    ).toHaveCount(0);
    await expect(
      office.getByRole('textbox', { name: /price/i }),
      'no price can be typed into the sale form',
    ).toHaveCount(0);
    test.fail(
      true,
      "gap: the generic sale has no price field, but there is no honey sale flow at all - no buyer quote panel, no honey-specific confirm and no 'the buyer's quote is the price' note.",
    );
    await expect(
      office.getByText(/the buyer's quote is the price/i),
    ).toBeVisible();
  });

  test('The result appears in the journal and inbox and can be opened from the receipt back to the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: no honey sale receipt links back to the lot, and none is posted to the journal or inbox',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/back to the lot/i)).toBeVisible();
  });

  test("Every quantity is bounded by the lot and the buyer's remaining capacity, unit-labelled in kg, and defaults to the smaller of the two.", async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      "gap: no honey sale stepper exists, so nothing bounds a quantity by the lot and the buyer's remaining capacity or defaults it to the smaller",
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/remaining capacity/i)).toBeVisible();
  });

  test('The deal block (unit price, premium, fees, net) is visible before Confirm, and the receipt stage stays in the dialog with the standing change and capacity used.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: there is no honey deal block and no in-dialog receipt stage with the standing change and capacity used',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/capacity used/i)).toBeVisible();
  });

  test('A buyer at zero capacity is disabled with "full today" in text, and the split tab is reachable from the same row.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: buyer capacity is not modelled, so no row is disabled with "full today" and there is no split tab',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/full today/i)).toBeVisible();
  });

  test('At 360 px the buyer board and split tab have no horizontal overflow, targets are 44 px, and axe is clean with the sell dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that the quoted net equals the posted cash for a split sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    test.fail(
      true,
      'gap: no split sale exists, so quoted net versus posted cash cannot be compared',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/quoted net/i)).toBeVisible();
  });
});
