import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Repeat-claim farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Insurance desk, the policy card, the
 * claim history timeline, the notice form, the appeal card and the indemnity
 * ticket.
 */
const prompt = loadPrompt('testing_prompts/37-repeat-claim-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Repeated filings for the same policy, event and year resolve to one claim.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no loss-notice form that previews the claim key and groups a repeat filing into the existing claim',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/claim key/i)).toBeVisible();
    await expect(office.getByText(/already exists/i)).toBeVisible();
  });

  test('A late notice is rejected with the window shown, unless an exception is documented.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the policy card does not show a notice window countdown or a late-notice exception path',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/notice window/i)).toBeVisible();
  });

  test('Appeal amount and date overrides are ignored and shown as ignored.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no appeal card showing amount and date as read-only values sourced from the claim record',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/comes from the claim record/i)).toBeVisible();
  });

  test('The coinsurance share is applied and itemized.', async ({ page }) => {
    test.fail(
      true,
      'gap: no indemnity ticket itemizes a coinsurance deduction',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/coinsurance/i)).toBeVisible();
  });

  test('Cash and receivables move once for the event.', async ({ page }) => {
    test.fail(
      true,
      'gap: no ticket states that cash and receivables were posted once for the event',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/posted once|once for event/i)).toBeVisible();
  });

  test('A second indemnity for the same event is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: nothing on the insurance surface flags a second indemnity for one event as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test("No raw tool name, JSON or event/claim id appears as the primary label; ids appear only as \"#C-118\" in a title or the timeline detail.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no claim timeline or notice form to check ids against, and no "#C-118" style short reference',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/#C-\d+/)).toBeVisible();
  });

  test("The notice form shows the claim-key verdict and notice window before submit, and every number (indemnity estimate, coinsurance share, days remaining) is unit-labelled with missing values reading \"Estimate unavailable\", not zero.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no notice form, and no value reads "Estimate unavailable" instead of zero',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimate unavailable/i)).toBeVisible();
  });

  test("Filing ends in an in-dialog receipt with the claim number, verdict and money line or \"No cash moves\", offering \"View claim\" and \"File another event\".", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: filing a notice has no in-dialog receipt with a claim number, verdict, money line and follow-up actions',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no cash moves/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'View claim' }),
    ).toBeVisible();
  });

  test('The notice form and appeal card share the one dialog shell; Escape closes with a discard guard and returns focus to the invoking button.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no notice form or appeal card, and no discard guard on a typed description',
    );
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the form and timeline have no horizontal overflow, and an axe scan of the form with its dialog open reports no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no notice form or claim timeline to measure; only the Finance desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/claim timeline/i)).toBeVisible();
  });

  test('A test names the behaviour: a second filing for the same policy, event and year renders "already exists" in the footer and creates no second posting.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no second filing can be made, so the footer verdict and the absence of a second posting cannot be observed',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/already exists/i)).toBeVisible();
    await expect(office.getByText(/no second posting/i)).toBeVisible();
  });
});
