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
      'gap: no event card or receipt shows a persisted event day beside a filing day - the card prints days active and days remaining, not the two dates, so their precedence cannot be observed',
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
      'gap: no filing form exists in Guided Farm, so a late claim cannot be filed, paid or checked for a single payment',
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
      'gap: no filing or dedupe result exists for a repeated event, field and year - the dedupe key is engine-side and never shown',
    );
    await expect(office.getByText(/already filed/i)).toBeVisible();
  });

  test('Earlier snapshots, notices and ledger lines are byte-identical after the filing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no history seal compares earlier snapshots, notices and ledger lines after a filing - the journal keeps hashes but nothing compares them',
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
      'gap: the engine caps aid plus indemnity together, but the desk shows only aid sources - the indemnity line for the same loss is never shown beside the aid line',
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
      'gap: there is no filing form, event picker or effective-date field labelled record-only - the aid action is the generic action dialog',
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
      'gap: no filing receipt exists with the event day, rate, amount, dedupe key, insurance verdict and a next action - the recovery ledger is a running total',
    );
    await expect(office.getByText(/dedupe key/i)).toBeVisible();
  });

  test('A missing amount is an error, never zero; a duplicate filing pays nothing and names the original.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: there is no claimed-amount field, so neither the missing-amount error nor a duplicate filing naming its original exists',
    );
    await expect(office.getByText(/enter the amount you lost/i)).toBeVisible();
  });

  test('The history seal compares hashes and names a changed row; "unchanged" is words, not just a colour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await aidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no history seal with row hashes and an "unchanged" verdict is rendered',
    );
    await expect(office.getByText(/seal verdict: unchanged/i)).toBeVisible();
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
