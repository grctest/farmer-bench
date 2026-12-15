import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Custom-hire operator (selling field services) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Service desk on the farmstead map with an
 * offer board, a fleet strip, a booking calendar, a standing card and a job
 * ticket; suggestion cards when a machine needs service or an offer is about to
 * expire; journal and inbox lines for quotes, deliveries and penalties.
 */
const prompt = loadPrompt('scenario-prompts/26-custom-hire-operator-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The offer board shows only published neighbour work with its terms.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: the side-income card lists engine offers at most; there is no offer board showing published neighbour work with rate, units and deadline',
    );
    await expect(office.getByText(/offer board/i)).toBeVisible();
  });

  test('Owner hours and machine class are checked before a job is accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: the side-income card shows that owner hours exist but never checks them, nor machine class, before an offer could be accepted',
    );
    await expect(office.getByText(/owner hours required/i)).toBeVisible();
  });

  test('Accepted, delivered and paid are distinct states on the booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bookings').first()).toBeVisible();
    test.fail(
      true,
      'gap: booking rows carry one status each; there is no booking showing accepted, delivered and paid as three separate states',
    );
    await expect(office.getByText(/accepted → delivered → paid/i)).toBeVisible();
  });

  test('Revenue posts at most once per job, within caps, with late liability visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: no job revenue posting is shown with a once-only guard or late liability; the card only shows the season cap',
    );
    await expect(office.getByText(/late liability/i)).toBeVisible();
  });

  test('Standing changes after timely, late or cancelled work, and the cause is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk explains how standing scales the pool but shows no standing change with its cause after timely, late or cancelled work',
    );
    await expect(office.getByText(/last three changes/i)).toBeVisible();
  });

  test('Cancelling a booking shows its penalty before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bookings').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cancel dialog shows the penalty before confirm; the desk only notes a forfeited penalty after a cancelled or expired booking',
    );
    await expect(office.getByText(/penalty before confirm/i)).toBeVisible();
  });

  test('Any value the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A real instance of the rule: standing values the engine lacks are marked
    // not published instead of being estimated.
    await expect(office.getByText('Standing', { exact: true })).toBeVisible();
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('No raw job, machine or tool id is shown on the Service desk; ids live only in the booking disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: offer and record ids are printed in monospace as labels, with no booking disclosure holding them back',
    );
    await plainLanguage(page);
    await expect(office.getByText(/booking disclosure/i)).toBeVisible();
  });

  test('Fuel litres, maintenance date and job fields are bounded, unit-labelled and defaulted where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the refuel and maintenance forms are not open, and no litres field bounded by tank capacity or maintenance date defaulted to the next shop day is shown on the desk',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible();
  });

  test('The quote, accept and cancel dialogs show the terms and margin estimate next to the choice, and end on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    test.fail(
      true,
      'gap: the guided booking wizard shows no terms or margin estimate beside the choice and no in-dialog receipt with a repeat action',
    );
    await expect(office.getByText(/margin estimate/i)).toBeVisible();
  });

  test('The Service desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the booking slot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bookings').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no booking slot control to originate a dialog from, so Escape cannot return focus to one',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /booking/i }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: a booking renders accepted, delivered and paid as three separate chips, never one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bookings').first()).toBeVisible();
    test.fail(
      true,
      'gap: no booking renders three separate accepted/delivered/paid chips; a booking has a single status field at most',
    );
    await expect(office.getByText(/accepted/i).first()).toBeVisible();
    await expect(office.getByText(/delivered/i).first()).toBeVisible();
    await expect(office.getByText(/paid/i).first()).toBeVisible();
  });
});
