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
 * Prevented planting indemnity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Crop Insurance" card, a Planting Window
 * panel during spring, and a Prevented Planting claim card when weather blocks
 * planting.
 */
const prompt = loadPrompt('sales-prompts/69-prevented-planting-indemnity-farmer.md');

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
  test('A student can see their coverage basis and file a prevented-planting claim without JSON or tool names.', async ({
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
      'gap: no Crop Insurance card or prevented-planting claim surface exists; the guided claim wizard starts from an existing policy and shows no coverage basis',
    );
    await expect(office.getByText(/coverage basis|APH/i)).toBeVisible();
  });

  test('APH history, coverage level and price basis are shown together and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no APH history chart, coverage-level picker or projected-price explanation in the claim wizard',
    );
    await expect(office.getByText(/APH/i)).toBeVisible();
    await expect(office.getByText(/coverage level/i)).toBeVisible();
    await expect(office.getByText(/projected price/i)).toBeVisible();
  });

  test('The premium split between farmer and subsidy is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no premium-split bar or farmer-paid versus subsidy dollar rows exist on the insurance surface',
    );
    await expect(office.getByText(/subsidy/i)).toBeVisible();
  });

  test('The notice and acreage-report deadlines are visible before they pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Crops desk has no planting-window strip with a notice or acreage-report deadline and countdown',
    );
    await expect(office.getByText(/acreage report/i)).toBeVisible();
    await expect(office.getByText(/notice deadline/i)).toBeVisible();
  });

  test('A yield typed in by the player cannot inflate the guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the APH basis is not shown read-only with a "from your harvest history" label, so a typed yield cannot be proven ignored',
    );
    await expect(
      office.getByText(/from your harvest history|read-only/i),
    ).toBeVisible();
  });

  test('A second notice for the same event shows the existing claim and pays nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no duplicate-notice refusal or existing-claim card is rendered',
    );
    await expect(office.getByText(/already has a claim|pays nothing/i)).toBeVisible();
  });

  test('The indemnity posts once and is inspectable in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no prevented-planting indemnity can post yet, so the journal has no single indemnity line to inspect',
    );
    await expect(turns.getByText(/indemnity/i)).toBeVisible();
  });

  test('A late or incomplete claim is explained with the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard has no late or incomplete state with a named next action',
    );
    await expect(
      office.getByText(/acreage report is missing|filed after the deadline/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the claim card; the claim is described by crop, acres and cause.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: policy records are listed by raw id, and the claim is not described by crop, acres and cause',
    );
    await expect(office.getByText(/crop, acres and cause/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: acres cap at the field, the guarantee carries bu/ac and $, and the indemnity is tagged "(estimate)" until posted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the wizard shows an unbounded acre field with no field cap, no bu/ac guarantee and no "(estimate)" indemnity tag',
    );
    await expect(office.getByText(/bu\/ac/i)).toBeVisible();
    await expect(office.getByText(/\(estimate\)/i)).toBeVisible();
  });

  test('Current state sits beside the choice: APH basis, coverage level and premium split are visible while the claim is filed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard shows none of the APH basis, coverage level or premium split beside the filing choices',
    );
    await expect(office.getByText(/premium split/i)).toBeVisible();
  });

  test('The claim ends in an in-dialog receipt comparing the single indemnity with the premium paid.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the wizard hands off to the generic action dialog and its receipt does not compare an indemnity with a premium',
    );
    await expect(office.getByText(/premium paid/i)).toBeVisible();
  });

  test('A 360 px render of the coverage card and claim card has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage card or claim card, only the guided claim wizard',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/coverage summary/i)).toBeVisible();
  });
});
