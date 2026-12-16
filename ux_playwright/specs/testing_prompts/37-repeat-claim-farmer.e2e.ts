import type { Locator, Page } from '@playwright/test';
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
 *
 * Analysis (Partially supported): Partially supported - the Money desk lists
 * policies with coverage, premium, deductible, expiry, claim status, an
 * estimated indemnity and appeal days, and the Guided claim wizard can pick a
 * policy, cause and acreage, but no surface previews the claim key, groups
 * filings by event, itemizes coinsurance or proves that an event posted once.
 *
 * Results (prompt_results/testing-readiness/repeat-claim-farmer): partially
 * functional, seed 42, runtime not re-probed; claim identity, acre pools,
 * notice windows, appeal override handling and single-posting guards are
 * engine-derived and correct; finding F-37-1 medium (the appeal remedy is
 * unreachable in the normal season flow), F-37-2/-3/-4 low.
 */
const prompt = loadPrompt('testing_prompts/37-repeat-claim-farmer.md');

/** The farm office with the Money desk open. */
async function moneyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the guided claim wizard from the Money desk. */
async function claimWizard(page: Page): Promise<Locator> {
  const office = await moneyDesk(page);
  await office.getByRole('button', { name: 'Guided claim' }).click();
  const wizard = office.getByRole('region', { name: 'Insurance claim' });
  await expect(wizard).toBeVisible();
  return wizard;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Repeated filings for the same policy, event and year resolve to one claim.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await claimWizard(page);
    // The wizard starts from a real policy list and cause chips.
    await expect(wizard.getByText('Pick the policy covering the loss.')).toBeVisible();
    test.fail(
      true,
      'gap: the plan is built from policy, acres and cause only - there is no event field, no claim key and no "already exists" verdict, so three reworded flood notices are three indistinguishable filings; the engine itself dedupes on pp_claim:<policy>:<event>:<year> with ALREADY_FILED and per-crop/per-policy acre pools',
    );
    await expect(wizard.getByText(/claim key/i)).toBeVisible();
    await expect(wizard.getByText(/already exists/i)).toBeVisible();
  });

  test('A late notice is rejected with the window shown, unless an exception is documented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: the notice window is not first-class - the UI only warns when a policy field already carries a due/deadline within 14 days, while the real 72-hour crop window lives in the engine; the engine enforces the 30-day non-crop and 72-hour crop windows with no exception path',
    );
    await expect(office.getByText(/notice window/i)).toBeVisible();
  });

  test('Appeal amount and date overrides are ignored and shown as ignored.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: F-37-1 (medium) - there is no appeal card, and even the Manual appeal is barely reachable: denials are written only at year-end settlement, the lookup is year-scoped and the window runs from the loss day, so an early-season loss can never be appealed; the override handling itself is correct (caller amount/date/evidence land only in ignoredArgs)',
    );
    await expect(office.getByText(/comes from the claim record/i)).toBeVisible();
  });

  test('The coinsurance share is applied and itemized.', async ({ page }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: the indemnity line is a record scalar, not a settled cheque - no gross / coinsurance / net breakdown exists and the word coinsurance appears nowhere in the web client; the engine applies the share (COINSURANCE_REQUIRED_PCT = 0.8), though F-37-3 (low) notes display and settlement compute it twice',
    );
    await expect(office.getByText(/coinsurance/i)).toBeVisible();
  });

  test('Cash and receivables move once for the event.', async ({ page }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: no ticket states that cash and receivables were posted once for the event - the generic settlement ticket has no event grouping; the engine posts once through pp_paid:, noncrop_claim_settled: and settledYear markers (F-37-2 notes assertLedgerBalanced is a balance check, not the dedupe guard)',
    );
    await expect(office.getByText(/posted once|once for event/i)).toBeVisible();
  });

  test('A second indemnity for the same event is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no held/finding row for insurance anywhere in the desks',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or event/claim id appears as the primary label; ids appear only as "#C-118" in a title or the timeline detail.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await plainLanguage(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: the policy table leads with the raw record id in mono and there is no claim timeline or notice form to carry a "#C-118" short reference',
    );
    await expect(office.getByText(/#C-\d+/)).toBeVisible();
  });

  test('The notice form shows the claim-key verdict and notice window before submit, and every number (indemnity estimate, coinsurance share, days remaining) is unit-labelled with missing values reading "Estimate unavailable", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await claimWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(
      wizard.getByText(
        'The claim form opens with this policy and acreage. The engine prices any indemnity.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no event, claim key or notice window in the wizard, and a missing indemnity is not rendered as "Estimate unavailable"',
    );
    await expect(wizard.getByText(/estimate unavailable/i)).toBeVisible();
  });

  test('Filing ends in an in-dialog receipt with the claim number, verdict and money line or "No cash moves", offering "View claim" and "File another event".', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await claimWizard(page);
    await expect(wizard.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the wizard hands off to a generic action form - no in-dialog receipt with a claim number, verdict, money line and follow-up actions exists',
    );
    await expect(wizard.getByText(/no cash moves/i)).toBeVisible();
    await expect(wizard.getByRole('button', { name: 'View claim' })).toBeVisible();
  });

  test('The notice form and appeal card share the one dialog shell; Escape closes with a discard guard and returns focus to the invoking button.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no notice form or appeal card, and no discard guard on a typed description',
    );
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the form and timeline have no horizontal overflow, and an axe scan of the form with its dialog open reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no notice form or claim timeline to measure - only the Money desk can be checked',
    );
    await expect(office.getByText(/claim timeline/i)).toBeVisible();
  });

  test('A test names the behaviour: a second filing for the same policy, event and year renders "already exists" in the footer and creates no second posting.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await claimWizard(page);
    await expect(wizard.getByText('Pick the policy covering the loss.')).toBeVisible();
    test.fail(
      true,
      'gap: no second filing can be made, so the footer verdict and the absence of a second posting cannot be observed; the engine dedupe (ALREADY_FILED, one scheduled item and one posting) is verified in source',
    );
    await expect(wizard.getByText(/already exists/i)).toBeVisible();
    await expect(wizard.getByText(/no second posting/i)).toBeVisible();
  });
});
