import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Non-crop insurance claims - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Insurance" cabinet card, a Structure
 * detail panel with a "Policy" tab, and claim reminders in the inbox after a
 * damage event.
 */
const prompt = loadPrompt('sales-prompts/68-noncrop-insurance-claim-farmer.md');

/** Open the Money desk and its guided insurance claim wizard. */
async function openClaimWizard(page: Page) {
  await openOffice(page, 'Money');
  await page.getByRole('button', { name: 'Guided claim' }).click();
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy a policy and file a claim without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(
      office.getByText('No insurance policy is on file.'),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: a fresh farm has no Insurance cabinet card or buy-policy flow; the Money desk only opens a guided claim wizard that starts from an existing policy',
    );
    await expect(
      office.getByRole('button', { name: /add policy|buy policy/i }),
    ).toBeVisible();
  });

  test('The coinsurance rule is explained with the expected payout fraction before a loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coinsurance meter or "you would recover about N%" sentence on the policy tab or in the claim wizard',
    );
    await expect(office.getByText(/coinsurance/i)).toBeVisible();
    await expect(office.getByText(/recover about \d+%/i)).toBeVisible();
  });

  test('The 30-day notice deadline is visible from the damage event onward.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard shows no 30-day notice countdown or damage-date deadline',
    );
    await expect(office.getByText(/30-day|30 day/i)).toBeVisible();
    await expect(office.getByText(/notice/i)).toBeVisible();
  });

  test('The payout is bounded by the event and never by a player-entered loss amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the payout preview shows no event-priced cap, and the wizard has no statement that a player-entered loss number is not used',
    );
    await expect(office.getByText(/bounded by the event|event cap/i)).toBeVisible();
  });

  test('A duplicate claim is refused and the existing claim is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no duplicate-claim refusal or existing-claim card is rendered in the claim wizard',
    );
    await expect(
      office.getByText(/already has a claim|already paid/i),
    ).toBeVisible();
  });

  test('The indemnity appears in the journal/inbox exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no claim can be filed or paid yet, so no single indemnity line exists in the journal',
    );
    await expect(turns.getByText(/indemnity/i)).toBeVisible();
  });

  test('A late or denied claim is explained with the next available action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no late or denied claim state with a next-action button in the claim wizard',
    );
    await expect(
      office.getByText(/notice window has closed|claim was denied|denied/i),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /view policy options|appeal|view claim/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the cabinet or claim wizard; structures are named and the claim is described by event.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: policies are listed by raw record id in a monospace span, and no structure name or event description is shown',
    );
    await expect(office.getByText(/structure/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: sum insured is capped at replacement value, and the indemnity carries $ and an "(estimate)" tag until settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no sum-insured input capped at replacement value and no indemnity line tagged "(estimate)"',
    );
    await expect(office.getByText(/\(estimate\)/i)).toBeVisible();
    await expect(office.getByText(/\$/).first()).toBeVisible();
  });

  test('Current state sits beside the choice: the existing policy, the coverage share and the notice days left are visible while filing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard never shows the existing policy, the coverage share or the notice days left beside the choice',
    );
    await expect(office.getByText(/coverage share/i)).toBeVisible();
    await expect(office.getByText(/days left/i)).toBeVisible();
  });

  test('The claim wizard ends in an in-dialog receipt that itemizes the payout and the coinsurance reduction.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the wizard closes into the generic action dialog; its receipt does not itemize a payout or a coinsurance reduction',
    );
    await expect(office.getByText(/coinsurance reduction/i)).toBeVisible();
  });

  test('A 360 px render of the policy tab and claim wizard has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no policy tab; only the guided claim wizard exists, so the named surface cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Policy' })).toBeVisible();
  });
});
