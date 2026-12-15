import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Realism_v1 deep-detail farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk's Zone view (field map with a
 * zone overlay), the Fields card's grid status chip, the Animals desk's
 * individual view, and the Run setup card that chooses standard or realism.
 *
 * Analysis (Needs core work): the zone board and grid telemetry already expose
 * real per-zone values and unit-labelled scales, but the core has a single
 * `realism_v1` ruleset with no standard mode to compare against, individual
 * livestock detail is never projected to the UI, and the zone order form is
 * still a comma-separated list.
 */
const prompt = loadPrompt('testing_prompts/06-realism-v1-deep-detail-farmer.md');

/** The farm office with the Fields desk open. */
async function fieldsDesk(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Fields');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An invalid ruleset is rejected with the valid choices named.', async ({
    page,
  }) => {
    await startFarm(page);
    // The run header prints the ruleset it ran with, read-only.
    await page.getByText('Run details').click();
    await expect(page.getByText('realism_v1').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ruleset picker and no invalid-ruleset refusal - `RulesetId` is the single literal `realism_v1` and the run header only prints the id (farm-summary.tsx:277-283)',
    );
    await expect(
      page.getByText(/standard or realism|choose standard or realism_v1/i).first(),
    ).toBeVisible();
  });

  test('A standard run with realism code present hashes identically to one without.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field desk').first()).toBeVisible();
    await office.getByRole('button', { name: 'History', exact: true }).click();
    await expect(
      office.getByRole('region', { name: 'Run history' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a realism ruleset cannot be deselected, so a standard run and a realism run with the same seed can never be compared by state hash',
    );
    await expect(office.getByText(/identical hash|hashes? (are )?identical/i).first()).toBeVisible();
  });

  test('Zone coverage is exact or explicitly labeled as a fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // The Zone board is the published zone surface, with acres and weights.
    await expect(office.getByText('Zone board').first()).toBeVisible();
    await expect(
      office.getByText(/field quality is weighted by acres/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Zone board lists published zone rows, but no zone work order exists to state its coverage and no order result is labelled exact coverage versus a legacy acres fallback (registry-work-order-zones.ts resolves the fallback but does not report it)',
    );
    await expect(office.getByText(/legacy field coverage|approximated/i).first()).toBeVisible();
  });

  test('The per-zone effect and the whole-field effect are shown together and agree.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // Per-zone quality is published as a percentage beside the field mean.
    await expect(office.getByText('Zone board').first()).toBeVisible();
    await expect(office.getByText(/\d+(\.\d+)?%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the board reports per-zone quality and says the field quality is acre-weighted, but no per-zone effect is composed against a whole-field effect with an agreement check',
    );
    await expect(office.getByText(/whole-field|field total/i).first()).toBeVisible();
    await expect(office.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('A herd page always states its cap and total.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: individual livestock detail is never projected - the herd page renders herd-level sections only, with no paged individual list and no cap or total',
    );
    await expect(office.getByText(/showing \d+ of \d+,? capped/i).first()).toBeVisible();
  });

  test('A system-set divergence stops the run with the names, never changes physics silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts').first()).toBeVisible();
    test.fail(
      true,
      'gap: a tick divergence is a thrown TypeError (tick.ts:143-163), not a player-facing card - no surface names the divergent systems or offers a report',
    );
    await expect(
      office.getByText(
        /The tick ran with a different set of systems than the canonical order\. The run stopped instead of changing the physics\./,
      ),
    ).toBeVisible();
  });

  test('A comparison across rulesets is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: the Runs desk has no compare view - the only mixed-ruleset treatment is a warning on the standalone Compare screen that still draws both runs',
    );
    await expect(
      office.getByText(/not comparable.*ruleset|Compare within a ruleset/i).first(),
    ).toBeVisible();
  });

  test('No zone id, animal id, grid key or raw tool name appears on a player surface; zones are picked by label and area, animals by tag.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // Acres are published, but the rows lead with raw field and zone ids.
    const zoneTable = office.getByRole('table').filter({
      has: office.getByRole('columnheader', { name: 'Acres' }),
    });
    await expect(zoneTable.first()).toBeVisible();
    test.fail(
      true,
      'gap: the Zone board prints the field id and zone id in monospace as the row labels (field-desk.tsx:801-802), and no zone or animal picker by label, area or tag exists',
    );
    await expect(
      office.getByRole('option', { name: /Zone .+ - [\d.]+ ac/ }).first(),
    ).toBeVisible();
  });

  test('Every number carries its unit (m, ha, %) and every list is bounded: the herd footer states cap and total, and the zone selection states how many of how many zones are chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // The Zone board publishes acres, weight percent and GDD with headers.
    await expect(office.getByRole('columnheader', { name: 'Acres' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Weight' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'GDD' })).toBeVisible();
    await expect(office.getByText(/\d+(\.\d+)?%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no herd footer with cap and total, and no zone selection control that states how many of how many zones are chosen',
    );
    await expect(office.getByText(/\d+ of \d+ zones/i).first()).toBeVisible();
  });

  test('The per-zone factors and the whole-field total are shown together before the confirm and again on the receipt with a reconciliation check.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // Per-zone quality is published as a percentage beside the field mean.
    await expect(office.getByText('Zone board').first()).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Quality' }),
    ).toBeVisible();
    await expect(office.getByText(/\d+(\.\d+)?%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone order preview or receipt exists, so per-zone factors and the field total are never shown together with a reconciliation check',
    );
    await expect(office.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('A missing value under realism reads "not available under this ruleset", and a standard run\'s figures are never shown beside realism\'s as if comparable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // Missing cells are honest, but in the generic words "not published".
    await expect(office.getByText(/not published|not settled/).first()).toBeVisible();
    test.fail(
      true,
      'gap: missing figures read "not published" or "not settled" everywhere, never "not available under this ruleset", and realism cannot be deselected at all',
    );
    await expect(
      office.getByText(/not available under this ruleset/i).first(),
    ).toBeVisible();
  });

  test('The zone order dialog and herd page are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field desk').first()).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the zone order dialog and the herd page this criterion names do not exist, and the Farm office itself does not close on Escape',
    );
    await page.keyboard.press('Escape');
    await expect(office).toBeHidden({ timeout: 1_000 });
  });
});
