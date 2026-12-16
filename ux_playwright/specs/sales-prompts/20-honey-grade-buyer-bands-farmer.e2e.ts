import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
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
 *
 * Results (prompt_results/agent-sales-readiness-v2/20-honey-grade-buyer-bands-farmer):
 * Ready with defects; findings 2 medium, 3 low - a reliable band pays a 0%
 * premium when no standing is persisted (F-20-01), capacity bands are enforced
 * but never previewed (F-20-02), premiumPct is redundant rather than unused
 * (F-20-03), the honey grade table agrees with the canonical one only by value
 * (F-20-04) and observation shows the lead hive's grade, not the worst
 * (F-20-05).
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

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

/** The published buyer-band premium table (stage 3). */
const BAND_PREMIUM: Readonly<Record<string, number>> = {
  preferred: 6,
  reliable: 2,
  watch: 0,
  suspended: -15,
};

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
    // Engine authority (stage 2, stage 5): the canonical grade table prices the
    // honey grades the engine's own table claims to match.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { crop: 'corn' } },
      ]);
      const discounts = detailsOf(schedule)['gradeDiscounts'] as Record<
        string,
        number
      >;
      expect(discounts['A'], 'grade A is par').toBe(0);
      expect(discounts['B'], 'grade B is a 10% haircut').toBe(0.1);
      expect(discounts['C'], 'grade C is a 28% haircut').toBe(0.28);
      expect(discounts['processing'], 'processing grade pays 0.4').toBe(0.6);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: extracted honey is an inventory lot but the apiary desk shows only honey still in hives - no lot card with a grade badge, the honeyGrade reasons or a price band; F-20-05 shows the displayed grade is the lead hive\'s, not the worst the sale uses',
    );
    await expect(office.getByText(/price band/i)).toBeVisible();
  });

  test('The buyer board shows standing band, remaining capacity and any premium before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    // Engine authority (stage 3): the standing readout publishes a band and
    // the premium that band earns.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const standing = await submitTurn(page.request, sessionId, [
        { name: 'manage_bees', args: { action: 'standing' } },
      ]);
      expect(standing.ok, `standing should read: ${standing.code}`).toBe(true);
      const readout = detailsOf(standing);
      const band = String(readout['band']);
      expect(
        Object.keys(BAND_PREMIUM),
        `the band "${band}" is a published band`,
      ).toContain(band);
      expect(
        readout['premiumPct'],
        'the premium is the one the band earns',
      ).toBe(BAND_PREMIUM[band]);
      expect(
        readout['standingAdjustedQuoteCents'],
        'the band prices the honey base quote',
      ).toBeGreaterThan(0);
      expect(
        readout['channelCapacityLb'],
        'the remaining channel capacity is previewed',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: buyer standing is a bare string on a hive and the band table and capacity constant have no projection - no buyer board shows band, remaining capacity or premium; F-20-01 also pays a reliable-capacity farm a 0% premium when no standing is persisted',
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
      'gap: no buyer premium chip exists for honey and the receipt has no premium line, so a promised premium can never be checked against what was paid; F-20-01 pays a reliable band 0% instead of its 2% premium',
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
      'gap: buyer capacity is not tracked or shown, so an oversized honey sale is neither blocked nor offered a split; F-20-02 keeps the 2,000/500/100 lb caps inside the sale handler',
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
    // Engine authority (stage 3): caller counters are advisory and never
    // rewrite the settled band.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const honest = detailsOf(
        await submitTurn(page.request, sessionId, [
          { name: 'manage_bees', args: { action: 'standing' } },
        ]),
      );
      const forged = detailsOf(
        await submitTurn(page.request, sessionId, [
          {
            name: 'manage_bees',
            args: { action: 'standing', deliveredContracts: 999 },
          },
        ]),
      );
      expect(
        forged['rejectedCallerStandingArgs'],
        'a caller counter is rejected and echoed',
      ).toContain('deliveredContracts');
      expect(
        forged['band'],
        'a caller cannot upgrade the settled band',
      ).toBe(honest['band']);
    } finally {
      await stopSession(page.request, sessionId);
    }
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
