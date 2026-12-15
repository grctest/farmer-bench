import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * One contractor pool, many enterprises - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Contractor card on the Farm board
 * (weekly pool, booked share, next available week); the enterprise cards'
 * "contractor booked" badges; the cancellation dialog.
 *
 * Analysis (Partially supported): the Contractors desk already reads the
 * published weekly pool, quotes and bookings per service, but the pool never
 * appears as one shared resource that enterprises draw down, and the engine's
 * `cancel_contractor_booking` has no player-facing path.
 */
const prompt = loadPrompt('extra-prompts/interaction/06-shared-resource-contention-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The sum of bookings across enterprises for a week never exceeds that week's pool.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quote comparison')).toBeVisible();
    await expect(
      office.getByText(
        /Next 8 quoted weeks per service|No contractor quotes published yet/,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the quote table prints Booked, Pool and Left per week but there is no pool bar, and no UI or test asserts that the sum of the player\'s bookings stays within the pool',
    );
    await expect(office.getByText(/never exceeds/i)).toBeVisible();
  });

  test("Each week's remaining pool is shown before a booking and updated after it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: the quote table can show a Pool and Left column, but no remaining-pool line appears in the booking wizard and no receipt updates it after a booking',
    );
    await expect(office.getByText(/remaining pool/i)).toBeVisible();
  });

  test('Cancelling a booking shows the penalty before confirm and applies the same rate to every enterprise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard quotes the 25% estimate only at its preview stage, and there is no cancellation dialog previewing the exact forfeit per booking or a per-enterprise rate comparison',
    );
    await expect(office.getByText(/same rate/i)).toBeVisible();
  });

  test('A booking refused for lack of capacity names the remaining days and the next week that can take it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: the desk can print "next week with capacity N" as a hint, but no refusal names the remaining crew days for the requested week or keeps the form filled',
    );
    await expect(office.getByText(/Only \d+ crew days remain/i)).toBeVisible();
  });

  test("The crew-day input is bounded by the remaining pool, unit-labelled, and defaulted to the job's quoted need; the week and enterprise are pickers, not typed ids.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(office.getByText('Book a contractor')).toBeVisible();
    // Field, Service and Week are guided steps, not typed ids.
    await expect(office.getByText('Pick the field the crew will work.')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard picks Field, Service and Week only; there is no crew-day stepper, no "(of N free)" line and no enterprise picker',
    );
    await expect(office.getByLabel(/crew days/i)).toBeVisible();
  });

  test("The review step shows rate, total, pool before -> after and this booking's cancellation penalty; the receipt stage appears in-dialog after booking or cancelling.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard preview shows an estimate and the 25% penalty, but not the pool before -> after, and the booking itself opens a separate action dialog with no in-desk receipt',
    );
    await expect(office.getByText(/pool before/i)).toBeVisible();
  });

  test('At 360 px the week strip scrolls without page overflow, controls are 44 px, and axe reports no serious or critical violations with the dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Capacity calendar')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: weeks are table rows and small text buttons, not a scrollable strip of 44 px week buttons; target size is not enforced',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /^Week \d+$/ }).first(),
    ).toBeVisible();
  });

  test('A test names the cap behaviour: two enterprises booking in one week never exceed the pool, and a third over-cap booking is refused with the next-week pointer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no two-enterprise booking scenario exists in Guided Farm; the pool is only a read-only quote table with no over-cap refusal path',
    );
    await expect(office.getByText(/third booking|over-cap/i)).toBeVisible();
  });
});
