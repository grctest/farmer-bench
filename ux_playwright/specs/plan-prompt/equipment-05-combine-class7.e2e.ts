import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Combine (used class 7) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Harvest card on ready fields, a Combine
 * card in Holdings, and a "Harvest day" guided sequence (configure -> harvest
 * -> unload -> store).
 *
 * Analysis (Partially supported): the used combine has a real machine dossier
 * (condition, fuel, service, header width and loss rows, calibration with a
 * named consequence, auction dependants) and harvest runs through the staged
 * action dialog, but header matching, settings windows, grain-tank/unload and
 * the loss report never reach the player in Guided Farm, so the harvest-day
 * loop the prompt describes is not playable end to end.
 */
const prompt = loadPrompt('plan-prompt/equipment-05-combine-class7.md');

/** Open the Equipment desk and select the used class-7 combine. */
async function selectCombine(page: import('@playwright/test').Page) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByText('Combine (used class 7)').first().click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can configure a header and harvest a field without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    // The harvest form is real: a field target and a named machine.
    await expect(harvest.getByLabel('Machine')).toBeVisible();
    await expect(
      harvest.getByLabel('Machine').locator('option', { hasText: 'Combine (used class 7)' }),
    ).toHaveCount(1);
    test.fail(
      true,
      'gap: the harvest form has field, machine and operator only - no header picker or header configuration step',
    );
    await expect(harvest.getByLabel(/header/)).toBeVisible();
  });

  test('Header crop scope is checked with the mismatch loss explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    await expect(harvest.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: no header is chosen and no crop-scope check or mismatch-loss warning exists in the Guided harvest form, although the engine refuses a mismatch in Manual',
    );
    await expect(harvest.getByText(/does not cover|crop scope/i)).toBeVisible();
  });

  test('Settings show a live loss estimate within the published windows.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    test.fail(
      true,
      'gap: no concave, fan or speed settings and no rotor-loss estimate exist in the harvest form, although the tool accepts them',
    );
    await expect(harvest.getByLabel(/concave/)).toBeVisible();
  });

  test('Grain tank fill and unload are visible and gated.', async ({ page }) => {
    await startFarm(page);
    const office = await selectCombine(page);
    // The dossier is real, with condition and ownership sections.
    await expect(office.getByText('Condition, wear & ownership')).toBeVisible();
    test.fail(
      true,
      'gap: the grain tank is projected by the server but the equipment desk never renders it, and unload_grain has no Guided entry or receiving picker',
    );
    await expect(office.getByText(/grain tank/i).first()).toBeVisible();
  });

  test('Losses and cracked-grain dock appear on the lot, not just in a log.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no harvest lot carries a loss or cracked-grain dock line, and no loss report exists - the engine returns rotor loss, cracked grain and dockage but no table is rendered',
    );
    await expect(page.getByText(/cracked grain|dockage/i).first()).toBeVisible();
  });

  test('Breakdown has a recovery path with contractor fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: no breakdown state or recovery path is published, and no contractor fallback is offered from a stalled harvest',
    );
    await expect(
      page.getByText(/contractor fallback|custom combine/i).first(),
    ).toBeVisible();
  });

  test('Resale/auction shows net and NAV before commitment.', async ({ page }) => {
    await startFarm(page);
    const office = await selectCombine(page);
    await expect(office.getByText('Resale value')).toBeVisible();
    test.fail(
      true,
      'gap: resale and book value are shown, but there is no auction preview with net proceeds or a NAV delta',
    );
    await expect(office.getByText(/net proceeds|NAV delta/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: there is no year-boundary review that re-reads a machine, so persistence across a save and a year cannot be shown in the UI',
    );
    await expect(page.getByText(/year-end (NAV )?review|season recap/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on the combine card; the header and receiver are named pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectCombine(page);
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: the card prints the raw machine id beside the name, and no header or receiver picker exists',
    );
    expect(await office.getByText(/combine_class7/).count()).toBe(0);
    await expect(office.getByRole('combobox', { name: /header/i })).toBeVisible();
  });

  test('Every setting is bounded, unit-labelled and defaulted inside its window, and out-of-window values show their loss instead of clamping silently.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    test.fail(
      true,
      'gap: no combine settings exist in the form, so there is no bounded, unit-labelled window and no loss shown for out-of-window values',
    );
    await expect(harvest.getByLabel(/fan .*rpm/i)).toBeVisible();
  });

  test('The harvest preview shows expected bushels, loss, dock, fuel and hours before the pass, with loss labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    await harvest.getByRole('button', { name: 'Review' }).click();
    test.fail(
      true,
      'gap: the review shows only generic changed sections and hashes - no expected bushels, loss, dock, fuel or hours for the pass',
    );
    await expect(harvest.getByText(/expected bushels/i)).toBeVisible();
  });

  test('The pass ends in the loss-report receipt with a harvest-another action.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    await harvest.getByRole('button', { name: 'Review' }).click();
    test.fail(
      true,
      'gap: there is no post-pass loss report and no harvest-another action - the receipt renders the outcome banner, not rotor/header/cracked rows with net graded bushels',
    );
    await expect(harvest.getByText(/Harvest another field/i)).toBeVisible();
  });

  test('At 360 px the settings and tank cards have no horizontal overflow and axe is clean with the unload prompt open.', async ({
    page,
  }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no settings or tank cards and no unload prompt, so only the plain harvest form can be checked',
    );
    await expect(harvest.getByRole('heading', { name: /unload/i })).toBeVisible();
  });
});
