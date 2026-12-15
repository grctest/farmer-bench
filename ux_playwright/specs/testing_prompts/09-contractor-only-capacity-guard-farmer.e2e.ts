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
 * Contractor-only capacity-guard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Contractor desk (quote list, booking
 * calendar, capacity meter), the Equipment desk's empty state ("no machines -
 * everything is hired"), the Reputation card, and the season planner's
 * operation list.
 */
const prompt = loadPrompt('testing_prompts/09-contractor-only-capacity-guard-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A quote shows its rate, scope and staleness before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quote comparison')).toBeVisible();
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(office.getByText('Book a contractor')).toBeVisible();
    await expect(office.getByText('Rate / acre')).toBeVisible();
    await expect(office.getByText('Crew cost')).toBeVisible();
    test.fail(
      true,
      'gap: a quote carries no staleness label - the booking preview says "Quote age: not published" and the quote table has no stale marker',
    );
    await expect(office.getByText(/stale/i).first()).toBeVisible();
  });

  test('An overlapping booking is refused with the conflicting window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(office.getByText('Book a contractor')).toBeVisible();
    test.fail(
      true,
      'gap: the booking wizard lists weeks with capacity but never detects an overlapping booking or names a conflicting window',
    );
    await expect(office.getByText(/This window overlaps/i)).toBeVisible();
  });

  test('Capacity reflects contractor slots and still honors truck-slot bounds.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Capacity calendar')).toBeVisible();
    test.fail(
      true,
      'gap: the capacity calendar shows booked/open crew-days but no truck-slot bound or truck capacity readout',
    );
    await expect(office.getByText(/truck.?slot/i).first()).toBeVisible();
  });

  test('A cancellation charges its penalty exactly once and frees the slot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(
      office.getByText(/collects the documented 25% penalty/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview states the 25% penalty but no cancellation receipt shows the penalty charged once and the freed slot',
    );
    await expect(office.getByText(/slot (is|was) free|freed/i)).toBeVisible();
  });

  test('Reputation changes are reflected in the capacity percentage with before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing')).toBeVisible();
    await expect(
      office.getByText(/Standing delta per booking: not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Standing panel shows a pool allocation factor but no capacity percentage before and after a reputation change',
    );
    await expect(
      office.getByText(/capacity percentage.*before.*after/i),
    ).toBeVisible();
  });

  test('A hired work order completes through the same crop path as an owned machine.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field verification')).toBeVisible();
    test.fail(
      true,
      'gap: no view traces a hired work order into the crop completion path; the desk only lists verification rows',
    );
    await expect(
      office.getByText(/completes? through the (same )?crop path/i),
    ).toBeVisible();
  });

  test('Any operation impossible for all contractors is reported as a finding, not routed around.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: there is no dead-end report - an operation no contractor can perform is not surfaced as a finding anywhere on the desk',
    );
    await expect(
      office.getByText(/no contractor can perform this operation/i),
    ).toBeVisible();
  });

  test('No contractor id, quote id or tool name appears on the desk; operations, contractors and windows are picked by name and capability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    await plainLanguage(page);
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    const steps = office.getByRole('list', { name: 'Steps' });
    await expect(steps).toContainText('Field');
    await expect(steps).toContainText('Service');
    await expect(steps).toContainText('Week');
  });

  test('Every rate and capacity number carries its unit (dollars, crew-days) and an unpublished capacity reads "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText('Capacity calendar')).toBeVisible();
    test.fail(
      true,
      'gap: an unpublished crew-day or capacity value renders as an em dash ("—"), not the word "unavailable"',
    );
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The booking preview shows rate, crew-days, window, deposit, penalty and capacity after before confirm; the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(
      office.getByText(/collects the documented 25% penalty/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview omits the deposit and the capacity after booking, and no receipt repeats the deal',
    );
    await expect(office.getByText(/deposit/i)).toBeVisible();
  });

  test('An overlapping slot is disabled with its conflict in text and the next free slot offered, and the default window is never a conflicting one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(office.getByText('Book a contractor')).toBeVisible();
    test.fail(
      true,
      'gap: week rows are never disabled for a conflict, carry no conflict text and offer no next free slot',
    );
    await expect(office.getByText(/next free slot/i)).toBeVisible();
  });

  test('The booking dialog is keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    const wizard = office.getByRole('region', { name: 'Book a contractor' });
    await expect(wizard).toBeVisible();
    await expect(wizard.getByRole('button', { name: 'Review' })).toBeVisible();
    await office.getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Tab');
    await expect(office.locator(':focus')).toHaveCount(1);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
