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
 *
 * Analysis (Partially supported): buying contractor crew capacity is a real,
 * honest surface (quote table, capacity calendar, three-step booking wizard
 * with an estimate ticket), but the sell side of the business - quoting
 * neighbour work, delivering the pass, protecting standing and reading a
 * season P&L - is one Side income card, a generic offer list and a cap
 * counter, with no desk of its own.
 *
 * Results (prompt_results/agent-readiness-v6/custom-hire-operator-farmer):
 * partially functional; findings 0 high open, 0 medium, 2 low - the two
 * custom-job tools have no hand-written schema or fallback entry (F26-02), and
 * the field-effect lookup uses the prefixed neighbour id while the standing
 * path strips it (F26-A); the prior High F26-01 is verified fixed with the
 * ordered operation preserved. Verified: offers and rates come from state,
 * owner hours are derived and checked unconditionally, accept is idempotent
 * (ALREADY_ACCEPTED), revenue is capped per phase and season, late liability is
 * capped at revenue, and standing/multipliers are engine-owned.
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
    // The card lists the engine's offers with rate and units.
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: the side-income card lists engine offers with an id, rate, units and a licence badge only - no neighbour, service, deadline, machine class, owner hours or expiry, and no board of its own; results stage 1 verifies offers are authored by state (known neighbour farms/co-ops or posted custom_offer applications) so a caller cannot invent a client, rate or unit count, and CustomHireOfferView carries only offerId, rateCents, units, licenceRequired and enablingTool',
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
      'gap: owner hours live in a separate Owner day card that the offer never links to, and the offer names no required machine class - accepting can silently overdraw the day or bind the wrong machine; results stage 3 verifies owner hours are derived unconditionally as units x hoursPerUnit + offFarmHours and checked before settlement (CAPACITY_EXCEEDED when oversized), and a licence-required offer refuses without the persisted custom_work_licence (LICENCE_REQUIRED)',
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
      'gap: a booking collapses to one done boolean derived from settled or a status word - accepted, delivered and paid never appear together as three chips; results stage 3/5 verify acceptance is idempotent (ALREADY_ACCEPTED, no second payment), settles revenue synchronously, and the field effect is a separate consequence, while contractor bookings settle asynchronously at Night',
    );
    await expect(office.getByText(/accepted → delivered → paid/i)).toBeVisible();
    await expect(office.getByText(/already accepted/i).first()).toBeVisible();
  });

  test('Revenue posts at most once per job, within caps, with late liability visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The cap remainder is already on the card.
    await expect(office.getByText('Side income')).toBeVisible();
    await expect(office.getByText(/cap/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no job revenue posting shows a once-only guard, the dominance guard or late liability - only the cap remainder is shown',
    );
    await expect(office.getByText(/late liability/i)).toBeVisible();
  });

  test('Standing changes after timely, late or cancelled work, and the cause is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The standing panel exists and explains the pool multiplier honestly.
    await expect(office.getByText('Standing', { exact: true })).toBeVisible();
    await expect(office.getByText(/not published/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the standing delta per booking is explicitly not published - there is no history of the last three changes with day and cause after timely, late or cancelled work',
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
      'gap: the buy-side wizard prints the 25% penalty but no sell-side cancel dialog shows the penalty before confirm - the desk only notes a forfeited penalty after a cancelled or expired booking',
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
      'gap: the refuel and maintenance forms are not open on the desk, so no litres field bounded by tank capacity or maintenance date defaulted to the next shop day can be read',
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
    // The buy-side wizard is real and is what Guided booking opens.
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(office.getByText('Book a contractor')).toBeVisible();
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
    // The Contractors desk itself can be measured at 360 px and with axe.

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
      'gap: no booking renders three separate accepted/delivered/paid chips - a booking has a single status field at most; results F26-A verifies the field-effect lookup compares candidate.id/parcelId with the prefixed offer.clientId (neighbour:<id>) while the standing path strips that prefix, so a clean job can settle cash with no work order or field effect',
    );
    await expect(office.getByText(/accepted/i).first()).toBeVisible();
    await expect(office.getByText(/delivered/i).first()).toBeVisible();
    await expect(office.getByText(/paid/i).first()).toBeVisible();
    await expect(office.getByText(/field effect/i).first()).toBeVisible();
  });
});
