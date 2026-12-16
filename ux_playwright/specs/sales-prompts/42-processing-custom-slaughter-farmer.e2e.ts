import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Custom slaughter and processing - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Processor" card on the Market board with
 * the next available slot; an animal card with a "Send to processing" action;
 * a receivables card in the Finance strip; inbox results when the payment
 * clears.
 *
 * Analysis (Partially supported): the processor is real in the engine (daily
 * capacity, slot planning, acceptance checks, welfare-adjusted payout, a
 * booked receivable that clears to cash) and the herd card offers the action
 * with a sale-block reason, but there is no processor hub, calendar, queue card
 * or receivable card; the player meets the math only inside a generic form and
 * a generic receipt.
 *
 * Results (prompt_results/agent-sales-readiness-v2/42-processing-custom-slaughter-farmer):
 * partial; findings 2 high, 5 medium, 4 low - slot capacity is booked against
 * the send day not the pickup day (H1), delivery refusals carry no enabling
 * tool (H2), the reported welfare multiplier is not the applied one (M1), the
 * queue read is a hypothetical plan (M2) and capacity shrinks as animals are
 * sent (M3).
 */
const prompt = loadPrompt('sales-prompts/42-processing-custom-slaughter-farmer.md');

/** The farm office with a desk open. */
async function officeDesk(page: Page, desk: string): Promise<Locator> {
  await openOffice(page, desk);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can book a slot, send an animal and see the resulting receivable without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no processor hub, slot calendar, send-to-processing step or receivable card - the processor is one button on a herd card',
    );
    await expect(
      office.getByRole('region', { name: 'Processor hub' }),
    ).toBeVisible();
  });

  test('A delivery with no available slot is refused with the next open slot offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a full day returns NO_DELIVERY_SLOT with the whole slot plan in the payload, but there is no calendar to browse and no refusal that offers the next open slot as a button',
    );
    await expect(office.getByRole('button', { name: /^Book day/ })).toBeVisible();
  });

  test('The preview shows dressing yield, welfare multiplier, fees, net receivable and payment date before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the dry run carries payoutCents, dueDay, welfareMultiplier and deliveryAcceptance, but the generic dialog ticket never lays out dressing yield, welfare, fee, net receivable and payment date as a preview',
    );
    await expect(
      office.getByRole('region', { name: 'Booking review' }),
    ).toBeVisible();
  });

  test('The receivable appears in Finance with a due date and converts to cash on that day.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Money');
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: the processing receivable appears only as an undated-looking row in Obligations among payables, with no dedicated receivable card, due day or collection state',
    );
    await expect(office.getByText(/due day \d+/i).first()).toBeVisible();
  });

  test('The queue depth changes when a load is sent and is visible before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    // Engine authority (stage 5): the queue read is state-backed and ignores
    // caller capacity figures; its remaining places come from the engine.
    const { sessionId } = await createSession(page.request);
    try {
      const queue = await submitTurn(page.request, sessionId, [
        {
          name: 'get_processor_queue',
          args: { dailyCapacityHead: 999_999, usedToday: 7 },
        },
      ]);
      expect(queue.ok, `the queue read answers: ${queue.code}`).toBe(true);
      expect(
        queue.results[0]?.ignoredArgs,
        'caller capacity figures are ignored',
      ).toEqual(['dailyCapacityHead', 'usedToday']);
      const details = queue.results[0]?.details ?? {};
      expect(details['dailyCapacityHead']).toEqual(expect.any(Number));
      expect(details['usedToday']).toEqual(expect.any(Number));
      expect(details['remainingToday']).toBe(
        Math.max(
          0,
          (details['dailyCapacityHead'] as number) -
            (details['usedToday'] as number),
        ),
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: capacity and slot planning exist in the engine but no queue depth is shown before booking, and no sent load updates a queue card',
    );
    await expect(office.getByRole('region', { name: 'Queue card' })).toBeVisible();
  });

  test('A refused animal is returned to the herd and the reason is kept on the delivery card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Animals');
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: every gate runs before head is removed, but reasons live only in the outcome banner - no delivery card keeps a refusal and no returned-to-herd state is shown',
    );
    await expect(office.getByText('Returned to farm')).toBeVisible();
  });

  test('The settlement ticket reconciles to the receivable that was promised.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the pickup settles into cash through a generic money-line receipt - there is no settlement ticket with dressed weight, yield, welfare band and net against the promised receivable',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement ticket' }),
    ).toBeVisible();
  });

  test('Welfare condition visibly changes the dressed value or the acceptance result.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Animals');
    // The herd card already publishes the welfare band, score and multiplier.
    await expect(
      office.getByText(/Welfare [a-z]+/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the welfare multiplier is a badge on the herd card - it is never shown changing the dressed value or an acceptance result in a booking preview',
    );
    await expect(office.getByText('Welfare multiplier')).toBeVisible();
  });

  test('No raw tool name, JSON, animal id or slot id appears on the processor hub, booking dialog or ticket; animals are named by tag and species.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: processing and lot records are listed by raw id, and no animal tag or species is shown on a processor surface',
    );
    await expect(office.getByText(/steer #\d+/i)).toBeVisible();
  });

  test("Head count is bounded by the eligible animals and the slot's remaining places, whole-numbered, unit-labelled and defaulted.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no head-count control on a processor booking, so no bound, unit chip or default exists',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head count/i }),
    ).toBeVisible();
  });

  test('The booking review shows the dressed-value range as an estimate, the welfare multiplier, the fee, the net receivable and the payment day before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no booking review exists with a ranged dressed-value estimate, welfare multiplier, fee, net receivable and payment day',
    );
    await expect(
      office.getByRole('region', { name: 'Booking review' }),
    ).toBeVisible();
  });

  test('The booking ends on an in-dialog receipt, and the settlement ticket reconciles to the receivable that was promised.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Processing');
    await expect(
      office.getByText('Processing lines', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no booking receipt or settlement ticket exists, so no reconciliation against the promised receivable can be read',
    );
    await expect(
      office.getByRole('button', { name: 'Book another' }),
    ).toBeVisible();
  });

  test('An unavailable animal is grouped with its reason and the date it becomes available, never silently omitted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Animals');
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no processing picker - unavailable animals are not grouped with a reason and an available date',
    );
    await expect(office.getByText(/unavailable .* day \d+/i)).toBeVisible();
  });

  test('A test names the withdrawal gate: an animal inside a withdrawal period cannot be booked into an earlier slot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Animals');
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no booking path compares a withdrawal period with a slot date - the herd page shows clocks without blocking a booking, and the gate is learned by refusal',
    );
    await expect(
      office.getByText(/cannot be booked before .* day/i),
    ).toBeVisible();
  });
});
