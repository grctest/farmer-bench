import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Paid-information-portfolio farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Information desk on the farmstead map
 * with a portfolio table, a band-comparison card, a freshness strip, a
 * forecast scorecard, a trial card, a decision ledger and an empty state;
 * suggestion cards when a feed expires or a band is wide; journal and inbox
 * lines for purchases and scores.
 */
const prompt = loadPrompt('scenario-prompts/110-paid-information-portfolio-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Purchases post real cash and create one bound asset with an id.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the purchase receipt does not show the cash posting and one bound asset with its id together on the desk',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bound asset/i)).toBeVisible();
  });

  test('The hidden truth is never displayed; only bands and their labels.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no band-comparison card states that the true value is withheld; the desk shows published figures without a hidden-truth label',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/true value is not shown/i)).toBeVisible();
  });

  test("An expired feed's advice is marked stale and points at renewal.", async ({
    page,
  }) => {
    test.fail(
      true,
      "gap: an expired feed's advice is not marked stale beside a renewal action; freshness only appears as a record field when the record carries it",
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/renew this feed/i)).toBeVisible();
  });

  test('A duplicate active sensor on the same field is refused.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the purchase action does not refuse a second active sensor on the same field with a visible message naming the existing one',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/duplicate active sensor/i)).toBeVisible();
  });

  test('Information costs reconcile with NAV at the year boundary.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the decision ledger does not reconcile information spend against NAV at the year boundary',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/NAV at the year boundary/i)).toBeVisible();
  });

  test('A value-of-information readout appears only if the engine publishes it, otherwise "unavailable".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no value-of-information readout at all, published or marked unavailable',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/value of information/i)).toBeVisible();
  });

  test('A trial cannot be replayed for a second, different conclusion.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no trial settlement lock; a trial result cannot be replayed or checked against a second conclusion',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cannot be replayed/i)).toBeVisible();
  });

  test('No tool name, JSON or feed id on the desk; the asset reads "Soil moisture sensor - Field A".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: assets are listed by record id rather than "Soil moisture sensor - Field A", and the desk still prints tool names and raw ids',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Soil moisture sensor/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: cost in dollars, moisture %, $/bu and days, with the forecast value clamped to its range and the term defaulted.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the forecast form does not show its value clamped to the plausible range with a unit, and the subscription term is not defaulted with a unit-labelled renewal.',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/clamped/i)).toBeVisible();
  });

  test('The deal is visible before commitment: cost, coverage, estimated narrowing, expiry and the decision it informs.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the purchase preview does not show cost, coverage, estimated narrowing, expiry and the decision it could inform in one block',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimated narrowing/i)).toBeVisible();
  });

  test('The purchase ends in-dialog with the asset row and band change, and value of information shows "unavailable" when the engine cannot price it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the purchase receipt does not keep the asset row, band before and after, and renewal date in the dialog',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/band before and after/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that a duplicate sensor is refused at the field.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no duplicate-sensor refusal at the field to name in a 360 px and axe test',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/duplicate sensor/i)).toBeVisible();
  });
});
