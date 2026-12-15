import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Non-crop asset insurance farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Insurance card on the Finance desk; an
 * Asset insurance screen with Policy, Assets, Claim and History tabs; an inbox
 * notice when an asset is damaged; a suggestion card ("Premium due in 5 days -
 * renew to keep coverage"); journal lines.
 */
const prompt = loadPrompt('scenario-prompts/115-non-crop-asset-insurance-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A policy shows coverage, premium, deductible, coinsurance, due day and inspection status.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the policy drawer shows coverage, premium, deductible, expiry and claim status, but no coinsurance and no inspection status',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/coinsurance/i)).toBeVisible();
  });

  test('The loss preview itemizes deductible, coinsurance and net payout before a claim is filed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the claim wizard does not itemize deductible, coinsurance share and net payout as separate preview lines.',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/net payout/i)).toBeVisible();
  });

  test('The notice deadline is shown from the recorded loss date, and a late claim is denied with both dates.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the notice deadline is not shown from the recorded loss date, and no denial cites the loss date and the filing date together',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/recorded loss date/i)).toBeVisible();
  });

  test('A lapsed year denies the claim and explains how to renew.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a lapsed policy is not surfaced on the policy card and the denial does not explain the renew action',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/lapsed year/i)).toBeVisible();
  });

  test('A second claim on the same loss is refused and links to the settled receipt.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no same-loss guard and no link from a refusal to the settled receipt',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/already claimed/i)).toBeVisible();
  });

  test('The indemnity appears exactly once in cash and NAV, with a receipt.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no claim receipt reconciles the indemnity once against cash and NAV',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/indemnity/i)).toBeVisible();
  });

  test('The history separates premiums, indemnities and uncovered losses.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no multi-year history tab separating premiums, indemnities and uncovered losses',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/uncovered losses/i)).toBeVisible();
  });

  test('No raw tool name, JSON or policy/asset id appears on a player surface; policy and asset pickers show human names with their values.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: policy fields fall back to raw record ids, and pickers do not show a human policy name with its coverage value',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Buildings policy/)).toBeVisible();
  });

  test('Coverage limit and deductible are bounded, unit-labelled ($) and defaulted from the current policy; the evidence date is a date picker defaulted to the recorded loss date.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the policy purchase form does not bound coverage and deductible with a $ chip defaulted from the current policy, and the evidence date is not defaulted from the loss date',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/coverage limit/i)).toBeVisible();
  });

  test('The loss preview and the receipt share one line order, and every payout figure is labelled estimate until the Night settlement posts.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no shared line order between preview and receipt, and the payout is not labelled as an estimate until Night settlement',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/will settle tonight/i)).toBeVisible();
  });

  test('The claim dialog ends in an in-dialog receipt, and the Asset insurance screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the claim dialog does not end on an in-dialog receipt stage, and the Asset insurance screen is not a reachable tabbed screen',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/claim receipt/i)).toBeVisible();
  });

  test('A test names the behaviour: deductible-plus-coinsurance itemisation in the preview and the receipt, and the late-claim denial citing both dates.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: neither the deductible-plus-coinsurance itemisation nor the late-claim denial with both dates exists',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/late claim/i)).toBeVisible();
  });
});
