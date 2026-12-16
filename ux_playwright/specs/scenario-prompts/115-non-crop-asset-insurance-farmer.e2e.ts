import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Non-crop asset insurance farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Insurance card on the Finance desk; an
 * Asset insurance screen with Policy, Assets, Claim and History tabs; an inbox
 * notice when an asset is damaged; a suggestion card ("Premium due in 5 days -
 * renew to keep coverage"); journal lines.
 *
 * Analysis (Partially supported): a Policies table and a guided claim wizard
 * live on the Finance desk, and the engine already owns non-crop enrollment,
 * renewal, coinsurance and notice-window pricing, but there is no Asset
 * insurance screen, no asset list, no coinsurance or inspection state, no
 * notice-deadline card, and the guided claim is crop-shaped (cause buttons
 * plus acres) rather than asset-shaped.
 *
 * Results (prompt_results/agent-readiness-v6/non-crop-asset-insurance-farmer):
 * overall Partially functional; findings 1 critical-less High (INS-03), 2
 * medium (INS-02, INS-04), 0 low; policy maths (coinsurancePayoutCents,
 * claimNoticeMet, nonCropLapsedYear), premium billing and lapse are live, but
 * the underwriter inspection has no caller (INS-02), a free incident is
 * accepted as claim evidence for any insured asset (INS-03) and re-enrolment
 * restores coverage without the missed premium (INS-04).
 */
const prompt = loadPrompt('scenario-prompts/115-non-crop-asset-insurance-farmer.md');

/** The farm office dialog opened on the Money desk. */
async function moneyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Money desk with the guided claim wizard open. */
async function claimWizard(page: Page): Promise<Locator> {
  const office = await moneyDesk(page);
  await office.getByRole('button', { name: 'Guided claim' }).click();
  await expect(
    office.getByText(/Pick the policy covering the loss/),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A policy shows coverage, premium, deductible, coinsurance, due day and inspection status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Policies table shows coverage, premium, deductible, expiry and claim only - coinsurance, the premium due day and the inspection state are never projected; INS-02: underwriterInspection has no caller, so the advertised NEGLIGENT_MAINTENANCE / RECORDS_INADEQUATE consequences can never occur',
    );
    await expect(office.getByText(/coinsurance/i).first()).toBeVisible();
    await expect(office.getByText(/inspection/i).first()).toBeVisible();
  });

  test('The loss preview itemizes deductible, coinsurance and net payout before a claim is filed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    // The wizard opens on a real policy picker, or says none is on file.
    await expect(
      office.getByText(/No insurance policy is on file|Pick the policy/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows policy lines and an indemnity marked estimate, with no deductible arithmetic and no coinsurance share',
    );
    await expect(office.getByText(/coinsurance/i)).toBeVisible();
    await expect(office.getByText(/net payout/i)).toBeVisible();
  });

  test('The notice deadline is shown from the recorded loss date, and a late claim is denied with both dates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    test.fail(
      true,
      'gap: the claim form still accepts lossDay and reportedDay, no loss card shows the notice deadline from the recorded loss date, and a late denial cites no dates',
    );
    await expect(office.getByText(/notice deadline/i)).toBeVisible();
    await expect(office.getByText(/filed day .* deadline/i)).toBeVisible();
  });

  test('A lapsed year denies the claim and explains how to renew.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    test.fail(
      true,
      'gap: the claim wizard has no lapse state and no renew verb - a lapsed policy can only be handled by the engine refusal in the generic form; INS-04: renew_non_crop_policy restores coverage without collecting the missed premium',
    );
    await expect(office.getByText(/lapsed/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /Renew/i })).toBeVisible();
  });

  test('A second claim on the same loss is refused and links to the settled receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    test.fail(
      true,
      'gap: there is no settled-receipt surface to link to and no second-claim refusal card - the duplicate is only an engine code in the generic form; INS-03: a free open_incident is accepted as loss evidence for any insured asset',
    );
    await expect(office.getByText(/already claimed/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Open receipt/i }),
    ).toBeVisible();
  });

  test('The indemnity appears exactly once in cash and NAV, with a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no claim receipt is rendered at all, so the indemnity cannot be reconciled once against cash and NAV',
    );
    await expect(office.getByText(/claim receipt/i)).toBeVisible();
  });

  test('The history separates premiums, indemnities and uncovered losses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Policies', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no year-by-year insurance history exists - premiums, indemnities and uncovered losses are never separated or compared',
    );
    await expect(office.getByText(/uncovered losses?/i)).toBeVisible();
    await expect(office.getByText(/by year|per year/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or policy/asset id appears on a player surface; policy and asset pickers show human names with their values.', async ({
    page,
  }) => {
    await startFarm(page);
    await moneyDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the policy picker prints the raw id in monospace beside the label, and no asset picker exists - a human name with its dollar value is never the identity',
    );
    await expect(
      page.getByRole('button', { name: /\$[\d,]+/ }).first(),
    ).toBeVisible();
  });

  test('Coverage limit and deductible are bounded, unit-labelled ($) and defaulted from the current policy; the evidence date is a date picker defaulted to the recorded loss date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    test.fail(
      true,
      'gap: no coverage-limit or deductible control exists with a $ chip, bounds and a current-policy default, and there is no evidence-date picker - the form takes a typed lossDay.',
    );
    await expect(office.getByLabel(/coverage limit/i)).toBeVisible();
    await expect(office.getByLabel(/evidence date/i)).toBeVisible();
  });

  test('The loss preview and the receipt share one line order, and every payout figure is labelled estimate until the Night settlement posts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    test.fail(
      true,
      'gap: there is no receipt to share a line order with, and no "will settle tonight" state - the wizard prints an adjuster-review estimate only',
    );
    await expect(office.getByText(/will settle tonight/i)).toBeVisible();
  });

  test('The claim dialog ends in an in-dialog receipt, and the Asset insurance screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Asset insurance screen and no in-dialog claim receipt, and the Finance desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('button', { name: /File another/i })).toBeVisible();
  });

  test('A test names the behaviour: deductible-plus-coinsurance itemisation in the preview and the receipt, and the late-claim denial citing both dates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await claimWizard(page);
    test.fail(
      true,
      'gap: neither behaviour exists - the preview has no deductible-plus-coinsurance itemisation and a late denial cites no dates',
    );
    await expect(office.getByText(/coinsurance share/i)).toBeVisible();
    await expect(office.getByText(/late claim|notice deadline/i).first()).toBeVisible();
  });
});
