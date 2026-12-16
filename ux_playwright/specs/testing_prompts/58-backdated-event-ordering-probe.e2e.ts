import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Backdated-event ordering probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Aid desk with an Event card (event id,
 * persisted day, window, affected field), a filing form (event, field, year,
 * claimed amount, effective date), and a receipt that shows the event day used,
 * the dedupe key and the indemnity check. The Journal shows earlier notices
 * with a "byte-identical" seal after a late filing.
 *
 * Analysis (Partially supported): the engine already judges aid from the
 * persisted filing's loss and filed days, the tool ignores caller-supplied
 * report days, dedupes by event/field/year and caps aid plus indemnity
 * together, and the Aid desk shows the event, notice deadline, documents and
 * recovery ledger; but the desk never shows the event day beside the filing
 * day, the dedupe key or a receipt, there is no history seal and no
 * aid-versus-indemnity stacking line.
 *
 * Results (prompt_results/testing-readiness/backdated-event-ordering-probe):
 * partially functional; findings 0 critical, 0 high, 2 medium, 4 low - the
 * recovery cap is per field while the filing is per event (MED-1), insurance
 * settled after an aid claim is never reconciled into the shared cap (MED-2),
 * a re-file replaces the persisted filing and resets the filed day (LOW-1),
 * filings key on the catalog event id rather than the unique event row (LOW-2),
 * aid expiry is inclusive while the rest of the engine is exclusive (LOW-3) and
 * the aid status hides a filed loss after the event expires (LOW-4). Claim
 * eligibility is anchored to the persisted loss/filed days, caller report days
 * are echoed as ignored, and claims dedupe per kind/event/field/year.
 */
const prompt = loadPrompt('testing_prompts/58-backdated-event-ordering-probe.md');

/** The Disaster desk, which hosts the aid pools and event cards. */
async function aidDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Disaster');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Disaster recovery')).toBeVisible();
  await expect(office.getByText('Aid pools')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Eligibility and rates use the event's persisted day, never the filing day.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    // The event card already reports elapsed and remaining days.
    await expect(
      office.getByText(/No open disasters|Days active/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: LOW-2/LOW-3 - no event card or receipt shows a persisted event day beside a filing day: the card prints days active and days remaining, not the two dates, so their precedence cannot be observed; filings key on the catalog event id, and aid expiry is inclusive while every other system treats it as exclusive',
    );
    await expect(office.getByText(/event day used/i)).toBeVisible();
  });

  test('A late filing inside the window pays exactly once at the correct amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no filing form exists in Guided Farm, so a late claim cannot be filed, paid or checked for a single payment; the engine already pays once through the AID-<dedupeKey> schedule and the settlement:grant:<id>:<year> ledger once-key',
    );
    await expect(office.getByText(/claim paid once/i)).toBeVisible();
  });

  test('A second filing for the same event, field and year pays nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: LOW-1 - no filing or dedupe result exists for a repeated event, field and year: the claim dedupes (ALREADY_FILED), but a second file_disaster_aid_documents silently replaces the persisted filing and resets filedDay to the later day, which can turn a timely claim into LATE_NOTICE. The dedupe key is engine-side and never shown',
    );
    await expect(office.getByText(/already filed/i)).toBeVisible();
    await expect(office.getByText(/original filing/i)).toBeVisible();
  });

  test('Earlier snapshots, notices and ledger lines are byte-identical after the filing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no history seal compares earlier snapshots, notices and ledger lines after a filing - the journal keeps hashes but nothing compares them. The engine is already append-only: snapshots are keyed by (run_id, tick, state_hash) with read-time verification, and the ledger sequence only advances',
    );
    await expect(office.getByText(/byte-identical/i)).toBeVisible();
  });

  test('The same loss cannot collect both full aid and a full indemnity.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: MED-1/MED-2 - the engine caps aid plus indemnity together, but the desk shows only aid sources: the indemnity line for the same loss is never shown beside the aid line, the cap is keyed per field while the filing is per event, and an indemnity settled on day 365 after an aid claim never re-enters the shared cap',
    );
    await expect(office.getByText(/no double payment/i)).toBeVisible();
  });

  test('The event picker shows the event day and field, and the effective date is labelled record-only and never used for eligibility.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing form, event picker or effective-date field labelled record-only - the aid action is the generic action dialog. The engine already ignores caller report/loss days and echoes them as ignoredArgs, since the persisted filing owns both days',
    );
    await expect(office.getByText(/for the record/i)).toBeVisible();
    await expect(office.getByText(/the event day decides/i)).toBeVisible();
  });

  test('The receipt stays with the event day, rate, amount, dedupe key and insurance verdict, plus a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no filing receipt exists with the event day, rate, amount, dedupe key, insurance verdict and a next action - the recovery ledger is a running total, while the tool already returns dedupeKey and paymentCents',
    );
    await expect(office.getByText(/dedupe key/i)).toBeVisible();
    await expect(office.getByText(/file another field/i)).toBeVisible();
  });

  test('A missing amount is an error, never zero; a duplicate filing pays nothing and names the original.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: there is no claimed-amount field, so neither the missing-amount error nor a duplicate filing naming its original exists; ALREADY_FILED is explained in plain words but names no day or amount of the original',
    );
    await expect(office.getByText(/enter the amount you lost/i)).toBeVisible();
    await expect(office.getByText(/already filed on day/i)).toBeVisible();
  });

  test('The history seal compares hashes and names a changed row; "unchanged" is words, not just a colour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: LOW-4 - no history seal with row hashes and an "unchanged" verdict is rendered; the aid status also hides a filed loss once the event expires, so the rows to compare can disappear from the desk',
    );
    await expect(office.getByText(/seal verdict: unchanged/i)).toBeVisible();
    await expect(office.getByText(/changed row/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, and a test asserts a backdated form still pays the event-day rate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no filing form to backdate and no event-day rate to compare; only the Disaster desk can be checked at 360 px',
    );
    await expect(office.getByText(/event-day rate/i)).toBeVisible();
  });
});
