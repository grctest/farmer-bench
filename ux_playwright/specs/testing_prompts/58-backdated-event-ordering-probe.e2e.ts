import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Backdated-event ordering probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Aid desk with an Event card (event id,
 * persisted day, window, affected field), a filing form (event, field, year,
 * claimed amount, effective date), and a receipt that shows the event day
 * used, the dedupe key and the indemnity check. The Journal shows earlier
 * notices with a "byte-identical" seal after a late filing.
 */
const prompt = loadPrompt('testing_prompts/58-backdated-event-ordering-probe.md');

/** The Disaster desk hosts the aid pools and event cards. */
async function openAidDesk(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Disaster');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Disaster recovery')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Eligibility and rates use the event's persisted day, never the filing day.", async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no event card or receipt shows a persisted event day beside a filing day, so their precedence cannot be observed',
    );
    await expect(office.getByText(/event day used/i)).toBeVisible();
  });

  test('A late filing inside the window pays exactly once at the correct amount.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no filing form exists, so a late claim cannot be filed or paid',
    );
    await expect(office.getByText(/claim paid once/i)).toBeVisible();
  });

  test('A second filing for the same event, field and year pays nothing.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no filing or dedupe result exists for a repeated event, field and year',
    );
    await expect(office.getByText(/already filed/i)).toBeVisible();
  });

  test('Earlier snapshots, notices and ledger lines are byte-identical after the filing.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no history seal compares earlier snapshots, notices and ledger lines after a filing',
    );
    await expect(office.getByText(/byte-identical/i)).toBeVisible();
  });

  test('The same loss cannot collect both full aid and a full indemnity.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: the stacking check between an aid line and an indemnity line for one loss is not shown anywhere',
    );
    await expect(office.getByText(/no double payment/i)).toBeVisible();
  });

  test('The event picker shows the event day and field, and the effective date is labelled record-only and never used for eligibility.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing form, event picker or effective-date field labelled record-only',
    );
    await expect(office.getByText(/for the record/i)).toBeVisible();
  });

  test('The receipt stays with the event day, rate, amount, dedupe key and insurance verdict, plus a next action.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no filing receipt exists with the event day, rate, amount, dedupe key, insurance verdict and a next action',
    );
    await expect(office.getByText(/dedupe key/i)).toBeVisible();
  });

  test('A missing amount is an error, never zero; a duplicate filing pays nothing and names the original.', async ({
    page,
  }) => {
    const office = await openAidDesk(page);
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
    const office = await openAidDesk(page);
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
    const office = await openAidDesk(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing form to backdate and no event-day rate to compare; only the Disaster desk can be checked at 360 px',
    );
    await expect(office.getByText(/event-day rate/i)).toBeVisible();
  });
});
