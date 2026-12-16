import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Contractor-only capacity-guard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Contractor desk (quote list, booking
 * calendar, capacity meter), the Equipment desk's empty state ("no machines -
 * everything is hired"), the Reputation card, and the season planner's
 * operation list.
 *
 * Analysis (Partially supported): the Contractor desk already publishes weekly
 * rates, crew-day capacity, a cheapest-week highlight, a capacity calendar,
 * contractor standing and a booking wizard with an estimate and the 25%
 * cancellation term, but the shared capacity board still speaks only of owned
 * machines and crew, there is no contractor-only empty state, no conflict card
 * with the next free slot, no stale-quote treatment, no dead-end report and no
 * before/after reputation, so a hired season is quotable but not fully
 * plannable.
 *
 * Results (prompt_results/testing-readiness/contractor-only-capacity-guard-farmer):
 * partially functional; findings 2 high, 4 medium, 3 low - F-09-01 a
 * zero-owned-machine farm cannot complete contractor planting and F-09-02
 * immediate contractor spraying bypasses the label gates (high); F-09-03 no
 * persisted capacity drawdown, F-09-04 an unbookable "next week" hint, F-09-05
 * disagreeing rate surfaces and F-09-06 next-year bookings uncounted (medium);
 * F-09-07 night forfeiture forgiven when cash is short, F-09-08 harvest can
 * charge without applying, F-09-09 several operations have no contractor
 * service (low).
 */
const prompt = loadPrompt('testing_prompts/09-contractor-only-capacity-guard-farmer.md');

/** The farm office with the Contractors desk open. */
async function contractorDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Contractors');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/**
 * The payload of one tool call, read back from the session inbox (the inbox
 * keeps every result, read-only and write alike).
 */
async function callTool(
  page: Page,
  name: string,
  args: Record<string, unknown> = {},
): Promise<{ result: { ok: boolean; code: string }; payload: Record<string, unknown> }> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    const result = await submitTurn(page.request, sessionId, [{ name, args }]);
    const detail = await sessionDetail(page.request, sessionId);
    const inbox = (detail.inbox ?? []) as readonly {
      tool?: string;
      raw?: string;
    }[];
    const entry = [...inbox].reverse().find((row) => row.tool === name);
    const parsed = JSON.parse(entry?.raw ?? '{}') as {
      data?: Record<string, unknown>;
    };
    return {
      result,
      payload: parsed.data ?? (parsed as Record<string, unknown>),
    };
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A quote shows its rate, scope and staleness before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    // The quote table publishes a rate and the crew-day capacity.
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText(/crew/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no staleness field and the wizard admits "Quote age: not published" (contractor-booking-wizard.tsx:126-130), so an old rate looks current; the three rate surfaces also disagree (F-09-05)',
    );
    await expect(office.getByText(/stale/i).first()).toBeVisible();
    await expect(office.getByText(/covers .*operation/i).first()).toBeVisible();
  });

  test('An overlapping booking is refused with the conflicting window.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const window = {
        service: 'till',
        fieldId: 'F-001',
        startDay: 5,
        endDay: 7,
      };
      const first = await submitTurn(page.request, sessionId, [
        { name: 'hire_contractor', args: window },
      ]);
      expect(first.ok, `the first booking succeeds: ${first.code}`).toBe(true);
      const second = await submitTurn(page.request, sessionId, [
        { name: 'hire_contractor', args: window },
      ]);
      expect(second.ok, 'the overlapping booking is refused').toBe(false);
      expect(second.code).toBe('WINDOW_OVERLAP');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the engine refuses with WINDOW_OVERLAP but the desk has no conflict card naming the overlapping booking and no next-free-slot offer (contractor-desk.tsx; hire-contractor.ts:559,727 names only the week)',
    );
    const office = await contractorDesk(page);
    await expect(office.getByText(/overlaps/i).first()).toBeVisible();
    await expect(office.getByText(/next free slot/i).first()).toBeVisible();
  });

  test('Capacity reflects contractor slots and still honors truck-slot bounds.', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority: the capacity payload carries the scheduler's crew,
    // machines and serviceable trucks - and no contractor field at all.
    const { result, payload } = await callTool(page, 'get_action_capacity', {});
    expect(result.ok, `capacity should answer: ${result.code}`).toBe(true);
    expect(typeof payload['crew'], 'crew slots are published').toBe('number');
    expect(typeof payload['trucks'], 'truck slots are published').toBe('number');
    expect(
      Object.keys(payload).some((key) => /contractor/i.test(key)),
      'contractor crew-days are absent from the shared capacity view',
    ).toBe(false);
    test.fail(
      true,
      'gap: F-09-01/F-09-03 - CapacityView carries only owned machine slots, crew slots and serviceable trucks (protocol.ts:3839-3846); contractor crew-days are a parallel path and the truck bound is not explained beside them',
    );
    await expect(
      payload,
      'the capacity view publishes contractor crew-days',
    ).toHaveProperty('contractorCrewDays');
  });

  test('A cancellation charges its penalty exactly once and frees the slot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText(/standing|reputation/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-09-07 (Low) - a cashless Night expiry removes the booking and docks -3 standing but posts no 25% penalty, while the agent cancel path refuses with INSUFFICIENT_FUNDS; and there is no dedicated cancellation receipt pairing the penalty with the freed slot',
    );
    await expect(office.getByText(/penalty/i).first()).toBeVisible();
    await expect(office.getByText(/freed slot/i).first()).toBeVisible();
  });

  test('Reputation changes are reflected in the capacity percentage with before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    // The standing card shows the current allocation factor and its range.
    await expect(office.getByText(/allocation|x1\.\d|0\.8.*1\.2/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the standing card explains the 0.8-1.2x range but the before/after delta is explicitly unpublished ("Standing delta per booking: not published", contractor-desk.tsx:542-546)',
    );
    await expect(office.getByText(/after this booking/i)).toBeVisible();
    await expect(office.getByText(/x1\.\d+ -> x1\.\d+/)).toBeVisible();
  });

  test('A hired work order completes through the same crop path as an owned machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText(/service/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-09-01 (High) a zero-owned-machine farm cannot complete contractor planting (bindRunnableCropWorkOrder returns NO_CAPABLE_EQUIPMENT), F-09-02 (High) immediate contractor spraying bypasses the label/stage/buffer/inventory gates, and F-09-08 (Low) a harvest hire can charge and report success without applying the harvest effect',
    );
    await expect(office.getByText(/hired/i).first()).toBeVisible();
    await expect(office.getByText(/same completion path/i)).toBeVisible();
  });

  test('Any operation impossible for all contractors is reported as a finding, not routed around.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText(/service/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-09-09 (Low) - fertilize, lime, irrigate, weed/mow, mulch, roll, stone-pick, construct and repair-tile have no contractor service at all, and no surface reports the dead end as a finding; the player sees a disabled action and may buy a machine instead',
    );
    await expect(
      office.getByText(
        'No contractor can perform this operation in this scenario. This has been flagged.',
      ),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Report/ }),
    ).toBeVisible();
  });

  test('No contractor id, quote id or tool name appears on the desk; operations, contractors and windows are picked by name and capability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: fields, weeks and booking records lead with ids/indices (contractor-booking-wizard.tsx:165,228; contractor-desk.tsx:380,188) instead of names and capabilities',
    );
    await expect(
      office.getByRole('combobox', { name: /contractor/i }),
    ).toBeVisible();
  });

  test('Every rate and capacity number carries its unit (dollars, crew-days) and an unpublished capacity reads "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    // Rates carry dollars and capacity is counted in crew-days.
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText(/crew-days?/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: a contractor-only farm reads "0 machine slots" from the owned-fleet capacity view and no surface says "unavailable" for an unpublished capacity - it shows a zero instead',
    );
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The booking preview shows rate, crew-days, window, deposit, penalty and capacity after before confirm; the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    const booking = await openAction(page, 'hire-contractor');
    // The estimate ticket already carries rate/acre, capacity left and the
    // penalty estimate.
    await expect(booking.getByText(/\/ac|per acre/i).first()).toBeVisible();
    await expect(booking.getByText(/capacity/i).first()).toBeVisible();
    await expect(booking.getByText(/penalty/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the preview is an estimate only - it carries no deposit line, no exact penalty formula beyond "25% of the estimate", and no capacity-after; the receipt does not repeat the deal (contractor-booking-wizard.tsx:113-146)',
    );
    await expect(booking.getByText(/deposit/i).first()).toBeVisible();
    await expect(booking.getByText(/capacity after/i).first()).toBeVisible();
  });

  test('An overlapping slot is disabled with its conflict in text and the next free slot offered, and the default window is never a conflicting one.', async ({
    page,
  }) => {
    await startFarm(page);
    const booking = await openAction(page, 'hire-contractor');
    await expect(booking.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the wizard lists weeks without marking a booked window in text, with no next-free-slot action, and the refusal only arrives after submitting the generic form',
    );
    await expect(booking.getByText(/booked:/i).first()).toBeVisible();
    await expect(
      booking.getByRole('button', { name: /Use .* day \d+/ }),
    ).toBeVisible();
  });

  test('The booking dialog is keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const booking = await openAction(page, 'hire-contractor');
    await noOverflow360(page, { dialog: true });
    await expect(booking).toBeVisible();
    test.fail(
      true,
      'gap: there is no calendar grid with day and phase as two arrow-navigable axes, and the dialog is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      booking.getByRole('grid', { name: /calendar|window/i }),
    ).toBeVisible();
  });
});
