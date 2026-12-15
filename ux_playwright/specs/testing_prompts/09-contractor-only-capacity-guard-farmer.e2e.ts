import type { Locator } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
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
 */
const prompt = loadPrompt('testing_prompts/09-contractor-only-capacity-guard-farmer.md');

/** The farm office with the Contractor desk open. */
async function contractorDesk(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Contractors');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Contractor services')).toBeVisible();
  return office;
}

/** Open the guided booking wizard and return its region. */
async function openBooking(page: Parameters<typeof openOffice>[0]) {
  const office = await contractorDesk(page);
  await office.getByRole('button', { name: 'Guided booking' }).click();
  const wizard = office.getByRole('region', { name: 'Book a contractor' });
  await expect(wizard).toBeVisible();
  return { office, wizard };
}

/** Advance the wizard `clicks` steps, stopping when Review is gone. */
async function walk(wizard: Locator, clicks: number) {
  for (let step = 0; step < clicks; step += 1) {
    const next = wizard.getByRole('button', { name: 'Review' });
    if ((await next.count()) === 0) break;
    if (await next.isEnabled()) await next.click();
  }
}

/** Open the guided booking and walk its three steps to the deal preview. */
async function bookingPreview(page: Parameters<typeof openOffice>[0]) {
  const opened = await openBooking(page);
  await walk(opened.wizard, 3);
  return opened;
}

/** Open the guided booking and stop on the crew-week list. */
async function bookingWeeks(page: Parameters<typeof openOffice>[0]) {
  const opened = await openBooking(page);
  await walk(opened.wizard, 2);
  return opened;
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
    // Rate and crew-day scope are published per quoted week.
    await expect(office.getByText('Quote comparison')).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Rate / acre' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Booked' }),
    ).toBeVisible();
    await expect(office.getByText(/crew-days include your bookings/)).toBeVisible();
    const { wizard } = await bookingPreview(page);
    await expect(wizard.getByText('Rate / acre')).toBeVisible();
    test.fail(
      true,
      'gap: a quote carries no staleness label - the booking preview says "Quote age: not published" and the quote table has no stale marker',
    );
    await expect(wizard.getByText(/stale/i)).toBeVisible();
  });

  test('An overlapping booking is refused with the conflicting window.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await bookingWeeks(page);
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: the booking wizard lists weeks with capacity but never marks a booked window, detects an overlap or names the conflicting window - the refusal only arrives from the generic hire form',
    );
    await expect(wizard.getByText(/This window overlaps/i)).toBeVisible();
  });

  test('Capacity reflects contractor slots and still honors truck-slot bounds.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText('Capacity calendar')).toBeVisible();
    test.fail(
      true,
      'gap: the capacity board projects owned machine slots, crew slots and serviceable trucks only - booked contractor crew-days are absent from it, and no truck-slot bound is explained',
    );
    await expect(office.getByText(/truck.?slot/i).first()).toBeVisible();
    await expect(office.getByText(/contractor crew-days/i).first()).toBeVisible();
  });

  test('A cancellation charges its penalty exactly once and frees the slot.', async ({
    page,
  }) => {
    await startFarm(page);
    const { office } = await bookingPreview(page);
    // The penalty is priced in the preview.
    await expect(
      office.getByText(/collects the documented 25% penalty/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview states the 25% penalty, but no cancellation receipt pairs the penalty charged once with the freed slot and the capacity after',
    );
    await expect(office.getByText(/slot (is|was) free|freed/i)).toBeVisible();
  });

  test('Reputation changes are reflected in the capacity percentage with before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText('Standing')).toBeVisible();
    // The current factor is shown, or the standing is honestly unpublished.
    await expect(
      office
        .getByText(/pool allocation/)
        .or(office.getByText(/Contractor standing is not published/)),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Standing panel shows the current pool allocation factor and explains the 0.8-1.2 range, but no capacity percentage before and after a reputation change - the delta is explicitly not published',
    );
    await expect(
      office.getByText(/capacity percentage.*before.*after|before.*after.*capacity/i),
    ).toBeVisible();
  });

  test('A hired work order completes through the same crop path as an owned machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText('Field verification')).toBeVisible();
    test.fail(
      true,
      'gap: no view traces a hired work order into the crop completion path - the work-order view has no hired/owned source tag and the desk only lists verification rows',
    );
    await expect(
      office.getByText(/completes? through the (same )?crop path/i),
    ).toBeVisible();
  });

  test('Any operation impossible for all contractors is reported as a finding, not routed around.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: there is no dead-end report - an operation no contractor can perform is not surfaced as a finding anywhere on the desk, only as a disabled action',
    );
    await expect(
      office.getByText(/no contractor can perform this operation/i),
    ).toBeVisible();
  });

  test('No contractor id, quote id or tool name appears on the desk; operations, contractors and windows are picked by name and capability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await plainLanguage(page);
    // Services read by name in the quote table.
    await expect(office.getByText(/Combine harvest|Spraying/).first()).toBeVisible();
    test.fail(
      true,
      'gap: field ids lead in the booking wizard and week indices and record ids lead in the quote and booking lists; contractors are not chosen by capability',
    );
    await expect(
      office.getByRole('button', { name: /can perform|by capability/i }).first(),
    ).toBeVisible();
  });

  test('Every rate and capacity number carries its unit (dollars, crew-days) and an unpublished capacity reads "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await contractorDesk(page);
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText(/crew-days include your bookings/)).toBeVisible();
    await expect(office.getByText(/%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: an unpublished crew-day or capacity value renders as an em dash ("—"), never the word "unavailable"',
    );
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The booking preview shows rate, crew-days, window, deposit, penalty and capacity after before confirm; the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await bookingPreview(page);
    // The preview prices the deal it does publish.
    await expect(wizard.getByText('Rate / acre')).toBeVisible();
    await expect(wizard.getByText('Crew cost')).toBeVisible();
    await expect(wizard.getByText(/Week/).first()).toBeVisible();
    await expect(
      wizard.getByText(/collects the documented 25% penalty/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview omits crew-days, the window as a date and phase, the deposit and the capacity after booking, and no receipt repeats the deal',
    );
    await expect(wizard.getByText(/deposit/i)).toBeVisible();
    await expect(wizard.getByText(/capacity after/i)).toBeVisible();
  });

  test('An overlapping slot is disabled with its conflict in text and the next free slot offered, and the default window is never a conflicting one.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await bookingWeeks(page);
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: week rows are never disabled for a conflict, carry no conflict text and offer no next free slot',
    );
    await expect(wizard.getByText(/next free slot/i)).toBeVisible();
  });

  test('The booking dialog is keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const { office, wizard } = await openBooking(page);
    await expect(wizard).toBeVisible();
    await expect(wizard.getByRole('button', { name: 'Review' })).toBeVisible();
    await office.getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Tab');
    await expect(office.locator(':focus')).toHaveCount(1);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
