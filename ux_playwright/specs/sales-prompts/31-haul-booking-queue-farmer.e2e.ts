import type { Locator, Page } from '@playwright/test';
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
 * Haul booking and queue - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Elevator card with slot meters; a Haul
 * planner; the delivery calendar; a missed-window notice.
 *
 * Analysis (Partially supported): the Settlement desk already shows elevator
 * capacity, per-day slot headroom, queue days, handling and idle rates, and a
 * Haul & settle wizard chains Book → Haul → Settle; but there is no
 * net-ranked destination list on the board, no delivery calendar or
 * missed-window notice, the "Delivery queue" table is not fed by real delivery
 * bookings, and the haul form cannot supply the fieldId the engine requires.
 *
 * Results (prompt_results/agent-sales-readiness-v2/31-haul-booking-queue-farmer):
 * functional with material defects; findings 0 high, 6 medium, 4 low - four
 * slot-availability readouts disagree (G31-01), the daily cap constant is a
 * duplicated fallback haul never re-checks (G31-02), queue wait never becomes
 * a charge (G31-03), the miss marker is written and cleared in one Night pass
 * (G31-04) and standing is split across keys and scores (G31-05).
 */
const prompt = loadPrompt('sales-prompts/31-haul-booking-queue-farmer.md');

/** The farm office with the Settlement desk open. */
async function settlementDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Settlement');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Settlement desk with the haul-and-settle wizard open inside it. */
async function haulWizard(page: Page): Promise<Locator> {
  const office = await settlementDesk(page);
  await office.getByRole('button', { name: 'Guided haul & settle' }).click();
  return office;
}

/** The receiving board shared by the desk and the wizard's first step. */
function destinationBoard(office: Locator): Locator {
  return office.getByRole('region', { name: 'Settlement destinations' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Remaining daily slots, queue and freight are visible before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    const board = destinationBoard(office);
    await expect(board).toBeVisible();
    // Slots and queue are published; freight is not.
    await expect(
      board.getByText(/bu free|No elevator receiving slots are published/).first(),
    ).toBeVisible();
    await expect(
      board.getByText(/Queue \d+ days|No elevator receiving slots are published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the board shows remaining bushels and queue days but no freight estimate per destination before booking - freight exists only as a per-km rate in the elevator slice',
    );
    await expect(
      office.getByRole('region', { name: 'Freight estimate' }),
    ).toBeVisible();
  });

  test('The daily cap is enforced on both booking and hauling, and an overbook is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    // Engine authority (stage 2): 10,000 bu is over every receiving band, and
    // the refusal publishes booked versus capacity and reserves nothing.
    const { sessionId } = await createSession(page.request);
    try {
      const overbook = async () =>
        submitTurn(page.request, sessionId, [
          {
            name: 'schedule_delivery',
            args: { dest: 'spot_elevator', bushels: 10_000, deliveryDay: 1 },
          },
        ]);
      const first = await overbook();
      expect(first.ok, 'an overbook is refused').toBe(false);
      expect(first.results[0]?.code).toBe('SLOT_FULL');
      const booked = first.results[0]?.details?.['booked'];
      const capacity = first.results[0]?.details?.['capacityBu'];
      expect(typeof booked, 'the refusal names booked bushels').toBe('number');
      expect(typeof capacity, 'the refusal names capacity').toBe('number');
      expect(booked as number).toBeLessThanOrEqual(capacity as number);
      const second = await overbook();
      expect(
        second.results[0]?.details?.['booked'],
        'the refused overbook reserved nothing',
      ).toBe(booked);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the board shows capacity but no remaining-slot figure beside Book, and the wizard never bounds or explains the daily cap - an overbook is refused only inside the engine (SLOT_FULL with booked, capacity and the next available day)',
    );
    await expect(
      office.getByRole('region', { name: 'Overbook refusal' }),
    ).toBeVisible();
  });

  test('The destination ranking is used by the chosen booking and shows net after freight and wait.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    const board = destinationBoard(office);
    await expect(board.getByRole('button', { name: 'Rank buyers' })).toBeVisible();
    await expect(
      board.getByText(/The ranking is computed by get_elevator_matrix/),
    ).toBeVisible();
    // Engine authority (stage 3): the matrix ranks by net and prices the top
    // buyer after freight and queue, even though the board does not project it.
    const { sessionId } = await createSession(page.request);
    try {
      const matrix = await submitTurn(page.request, sessionId, [
        { name: 'get_elevator_matrix', args: { crop: 'corn', bushels: 100 } },
      ]);
      expect(matrix.ok, `the matrix answers: ${matrix.code}`).toBe(true);
      const details = matrix.results[0]?.details ?? {};
      expect(details['rankedBuyerId']).toEqual(expect.any(String));
      expect(
        details['dest'],
        'the chosen buyer is the top-ranked net offer',
      ).toBe(details['rankedBuyerId']);
      expect(details['marketQuoteCentsPerBu']).toEqual(expect.any(Number));
      expect(details['queueWaitHours']).toEqual(expect.any(Number));
      expect(details['remainingCapacityBu']).toEqual(expect.any(Number));
      expect(details['settlementCents']).toEqual(expect.any(Number));
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the board lists unranked shared slots and deliberately does not project the ranked net matrix (MATRIX_NOT_PUBLISHED names destination net estimates and per-buyer capacity), so the booking is never tied back to a ranking',
    );
    await expect(
      office.getByRole('table', { name: 'Ranked destinations' }),
    ).toBeVisible();
  });

  test('Queue wait affects when settlement happens and is visible while waiting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    const board = destinationBoard(office);
    await expect(
      board.getByText(/Queue \d+ days|No elevator receiving slots are published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: queue is a days-to-next-slot badge, not the wait hours that price idle cost, and there is no queue view showing the wait pushing the settlement day while the truck waits - when no slots are published the queue is coerced to 0 days instead of "wait unknown"',
    );
    await expect(office.getByRole('region', { name: 'Queue view' })).toBeVisible();
  });

  test('A missed window changes standing, and the change is visible on the buyer card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyer board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buyer card publishes standing and the miss penalty, but there is no missed-window notice and no standing delta showing what a missed window changed',
    );
    await expect(
      office.getByRole('region', { name: 'Missed-window notice' }),
    ).toBeVisible();
  });

  test('The player can rebook after a miss without losing the load.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: there is no missed-window state and no Rebook action, so recovery cannot be exercised',
    );
    await expect(office.getByRole('button', { name: 'Rebook' })).toBeVisible();
  });

  test('The booked destination is the one that receives the grain.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the booking receipt never names the destination that received the grain - the wizard only tracks the next stage, and the Delivery queue is a digest over contract/ticket-like records rather than the player\'s delivery bookings',
    );
    await expect(
      office.getByRole('region', { name: 'Booking receipt' }),
    ).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the booking and ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: no journal or inbox entry links a haul result to its booking and ticket',
    );
    await expect(
      office.getByRole('link', { name: /booking and ticket/i }),
    ).toBeVisible();
  });

  test('No raw destination id, booking id or JSON appears on the haul board; names, capacity and driver are shown instead.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    const board = destinationBoard(office);
    await expect(
      board.getByText(/bu free|No elevator receiving slots are published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: receiving-day rows print the raw slot id in mono, and no driver or truck identity is shown anywhere on the haul board - only a serviceable-trucks count lives in the Work Orders desk',
    );
    await expect(board.getByText('Driver')).toBeVisible();
  });

  test('Slot bushels, freight and quantity are bounded, unit-labelled and defaulted from the load; unavailable trucks keep their reason visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: there is no truck picker with capacity, driver and availability reasons, and with no saleable lot the quantity input (which has no max or unit chip) cannot be reached or bounded',
    );
    await expect(
      office.getByRole('combobox', { name: /truck/i }),
    ).toBeVisible();
  });

  test('The booking confirm shows slot, window, freight, wait and net before the slot is reserved, and the booking ends on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: no pre-booking summary shows slot, window, freight, wait and net, and the wizard closes after opening the next action instead of ending on an in-dialog booking receipt',
    );
    await expect(
      office.getByRole('region', { name: 'Booking review' }),
    ).toBeVisible();
  });

  test('The planner is axe-clean, has no horizontal overflow at 360 px (the calendar scrolls only inside its own region), and returns focus to the haul board on Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await haulWizard(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery calendar or week strip region, and Escape from the inline haul wizard does not return focus to the haul board',
    );
    await expect(
      office.getByRole('region', { name: 'Delivery calendar' }),
    ).toBeVisible();
  });

  test('A test names the cap behaviour: an overbook is refused and reserves nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: no player surface states or proves that an overbook is refused and reserves nothing - the cap and its SLOT_FULL refusal live only inside the engine',
    );
    await expect(office.getByText(/reserves nothing/i)).toBeVisible();
  });
});
