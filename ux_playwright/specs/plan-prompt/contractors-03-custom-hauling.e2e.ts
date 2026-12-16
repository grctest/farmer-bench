import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Custom grain hauling - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Grain to move" card that leads with
 * Elevator Delivery; a secondary "Hire a haul crew" explainer with the
 * recorded-only badge; a post-booking note pointing to delivery.
 *
 * Analysis (Partially supported): the Haul & settle wizard is a real delivery
 * flow with a lot picker, a bounded unit label, a settlement estimate, a
 * destination board with elevator capacity and a booking chain, and the
 * contractor desk does warn "Records the hire - move the grain yourself after
 * booking" when the action description says so; but the warning is a sniffed
 * sentence rather than a persistent recorded-only banner, the My Bookings list
 * has no "Recorded only" chip, the projected `recordedOnly` field is never
 * rendered, and there is no reconciliation of crew cost against delivery
 * revenue.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-hauling):
 * partially functional; stages 1, 5-10 fully functional, 2-4 and 11 partially
 * functional, economics not established; findings 4 medium, 5 low - HU-01
 * immediate hires do not draw the physical pool, HU-02 the recorded-only
 * response names a hauled lot/bushels/destination with no grain movement,
 * HU-03 the next-week hint exceeds bookable capacity, HU-04 an unaffordable
 * forfeiture avoids the 25% penalty.
 */
const prompt = loadPrompt('plan-prompt/contractors-03-custom-hauling.md');

async function openContractors(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Contractors');
  return page.getByRole('dialog', { name: 'Farm office' });
}

async function openWizard(page: Page) {
  const office = await openContractors(page);
  await office.getByRole('button', { name: 'Guided booking' }).click();
  const wizard = office.getByRole('region', { name: 'Book a contractor' });
  await expect(wizard).toBeVisible();
  return { office, wizard };
}

async function openPreview(page: Page) {
  const { office, wizard } = await openWizard(page);
  for (let step = 0; step < 3; step += 1) {
    await wizard.getByRole('button', { name: 'Review' }).click();
  }
  await expect(wizard.getByRole('button', { name: 'Open booking form' })).toBeVisible();
  return { office, wizard };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between hiring a haul crew and delivering grain.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Hauling' }),
    ).toBeVisible();
    await expect(
      office.getByText(
        'Records the hire - move the grain yourself after booking.',
      ).first(),
    ).toBeVisible();
  });

  test('The recorded-only warning appears on the service card and at confirmation.', async ({
    page,
  }) => {
    const { office, wizard } = await openWizard(page);
    await expect(
      office.getByText(
        'Records the hire - move the grain yourself after booking.',
      ).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the recorded-only warning is a sentence sniffed from the action description, never a durable badge repeated at the confirm button; "This books a crew. Grain stays in the bin until you deliver." does not exist (HU-02: the immediate payload still names hauledLotId, hauledBushels and dest although no inventory moves)',
    );
    await expect(
      wizard.getByText(
        'This books a crew. Grain stays in the bin until you deliver.',
      ),
    ).toBeVisible();
  });

  test('A haul booking posts cost and crew-days but changes no bin stock, inventory or receivable.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows no post-booking statement that bin stock, inventory and receivables are unchanged; there is no bin-stock readout on this surface',
    );
    await expect(office.getByText(/Bin stock unchanged/)).toBeVisible();
  });

  test('Delivery is a separate, complete flow that moves grain and posts freight.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no grain-delivery form exists in the contractor flow; delivery, freight and receivables live on other desks with no back-link to the crew booking',
    );
    await expect(
      office.getByRole('button', { name: 'Deliver grain to elevator' }),
    ).toBeVisible();
  });

  test('The reconciliation shows crew cost beside real delivery revenue.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Quote vs settled')).toBeVisible();
    test.fail(
      true,
      'gap: no reconciliation panel pairs the crew hire cost with the freight and revenue actually posted by a delivery - the journal only shows separate ledger lines; HU-01 means the hire does not even draw the crew-day pool it is priced from',
    );
    await expect(office.getByText(/Freight reconciliation/)).toBeVisible();
  });

  test('Quote, total and cancellation penalty are previewed.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    await expect(
      wizard.getByText(/Cancelling a booked window collects the documented 25% penalty/),
    ).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 700c/acre hauling base rate.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'get_contractor_market' },
      ]);
      expect(
        result.ok,
        `get_contractor_market should answer: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | {
            weekCount?: number;
            cancellationPct?: number;
            quotes?: readonly {
              service: string;
              weeks: readonly { baseRateCents: number }[];
            }[];
          }
        | undefined;
      expect(details?.weekCount, 'eight quoted weeks').toBe(8);
      expect(details?.cancellationPct).toBe(25);
      const hauling = details?.quotes?.find(
        (quote) => quote.service === 'hauling',
      );
      expect(hauling?.weeks[0]?.baseRateCents).toBe(700);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('No UI copy or badge implies a haul booking delivered grain.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByText(
        'Records the hire - move the grain yourself after booking.',
      ).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Hauling service card still describes the hire as "Field grain moved to storage.", which implies the booking moves grain',
    );
    await expect(office.getByText('Field grain moved to storage.')).toHaveCount(0);
  });

  test('A cancelled booking leaves no phantom delivery.', async ({ page }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: the cancel path (and its receipt) is not rendered on the contractor desk, so nothing proves a cancelled hire left no delivery behind',
    );
    await expect(office.getByText(/no delivery was created/)).toBeVisible();
  });

  test('Delivery and hire are separate forms with distinct pickers; hire acres and offer are bounded, and delivery quantity is bounded by bin stock with units.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no separate delivery form with a bin-stock-bounded quantity; only the hire wizard exists',
    );
    await expect(wizard.getByLabel(/quantity/i)).toBeVisible();
  });

  test('Each ends in its own receipt: the hire says "no grain moved", the delivery itemises tonnes, freight and receivable.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: neither the hire receipt ("Cost posted, no grain moved") nor a delivery receipt (tonnes, freight, receivable) is rendered',
    );
    await expect(wizard.getByText(/Cost posted, no grain moved/)).toBeVisible();
  });

  test("The recorded-only warning repeats at the hire confirm and in the chip's accessible name.", async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByText(
        'Records the hire - move the grain yourself after booking.',
      ).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no "Recorded only" chip exists in My Bookings, so its accessible name "Records a cost; does not move grain" cannot be announced',
    );
    await expect(
      office.getByText('Records a cost; does not move grain'),
    ).toBeVisible();
  });

  test('A cancelled hire receipt states that no delivery exists, and bin stock and inventory are unchanged.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: cancellation returns no receipt and no bin/inventory unchanged statement; the phantom-delivery check is not surfaced',
    );
    await expect(office.getByText(/no delivery was created/)).toBeVisible();
  });

  test('At 360 px both dialogs do not overflow, and axe is clean with each open.', async ({
    page,
  }) => {
    const { office } = await openWizard(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the delivery dialog does not exist, so only the hire wizard can be scanned at 360 px',
    );
    await expect(
      office.getByRole('button', { name: 'Deliver grain to elevator' }),
    ).toBeVisible();
  });
});
