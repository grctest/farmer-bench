import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Realism_v1 deep-detail farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk's Zone view (field map with a
 * zone overlay), the Fields card's grid status chip, the Animals desk's
 * individual view, and the Run setup card that chooses standard or realism.
 */
const prompt = loadPrompt('testing_prompts/06-realism-v1-deep-detail-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An invalid ruleset is rejected with the valid choices named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: the run setup has no ruleset chooser and no invalid-ruleset refusal; the ruleset is only echoed read-only in the farm header and history',
    );
    await expect(office.getByText(/standard or realism/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A standard run with realism code present hashes identically to one without.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: a realism ruleset cannot be selected, so a standard run and a realism run with the same seed cannot be compared by state hash',
    );
    await expect(office.getByText(/identical hash|hashes? (are )?identical/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Zone coverage is exact or explicitly labeled as a fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone work order exists to state its coverage, and no coverage-mask summary marks exact coverage versus an approximated fallback',
    );
    await expect(office.getByText(/coverage mask|approximated/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The per-zone effect and the whole-field effect are shown together and agree.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the zone board reports per-zone quality and says the field quality is acre-weighted, but no per-zone effect is composed against a whole-field effect with an agreement check',
    );
    await expect(office.getByText(/whole-field|field total/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A herd page always states its cap and total.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a fresh farm has no herd page to open, and no individual-detail list with a cap and total exists',
    );
    await expect(office.getByText(/showing \d+ of \d+/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A system-set divergence stops the run with the names, never changes physics silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /^Try it/ }).click();
    await expect(office.getByText('Divergence log').first()).toBeVisible();
    test.fail(
      true,
      'gap: the divergence log only lists journal entries - no system-set mismatch stops the run, and no refusal names the systems in canonical order',
    );
    await expect(office.getByText(/canonical order/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A comparison across rulesets is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: no comparison view is reachable from the desk, so a mixed-ruleset pair is never refused with a reason',
    );
    await expect(office.getByText(/not comparable|mixed rulesets/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('No zone id, animal id, grid key or raw tool name appears on a player surface; zones are picked by label and area, animals by tag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the zone board and records print raw field/zone ids in monospace, and no zone or animal picker by label, area or tag exists',
    );
    await expect(office.getByText(/picked by label|animals by tag/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Every number carries its unit (m, ha, %) and every list is bounded: the herd footer states cap and total, and the zone selection states how many of how many zones are chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no herd footer with cap and total, and no zone selection control that states how many of how many zones are chosen',
    );
    await expect(office.getByText(/\d+ of \d+ zones/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The per-zone factors and the whole-field total are shown together before the confirm and again on the receipt with a reconciliation check.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no zone order preview or receipt, so per-zone factors and the field total are never shown together with a reconciliation check',
    );
    await expect(office.getByText(/reconcil/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A missing value under realism reads "not available under this ruleset", and a standard run\'s figures are never shown beside realism\'s as if comparable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: missing figures read "not published"/"not settled" everywhere, never "not available under this ruleset", and realism cannot be selected at all',
    );
    await expect(office.getByText(/not available under this ruleset/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The zone order dialog and herd page are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the zone order dialog and herd page this criterion names do not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });
});
