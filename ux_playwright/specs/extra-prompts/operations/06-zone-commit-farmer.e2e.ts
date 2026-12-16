import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Zone-commit farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field detail with a zone grid, the Zone
 * sheet with a coverage ring and the "Commit zone" verb, the Field grade card
 * with the multiplier breakdown, and the Spatial health strip.
 *
 * Analysis (Partially supported): the Zone board publishes zones, weight
 * share, strip rows and a committed stamp, but there is no zone sheet, no
 * field-grade card, no multiplier breakdown and no spatial-health strip, and
 * the commit itself is an engine settlement with no player receipt.
 *
 * Results (prompt_results/agent-extra-readiness/operations/zone-commit-farmer):
 * composition math is correct, the commit loop loses zone-committed inventory;
 * findings 0 critical, 1 high, 0 medium, 3 low - `zoneFactor` composes
 * multiplicatively to the legacy whole-field multiplier and the commit bit is
 * stamped with the effect, but the dispatch reconciliation overwrites inventory
 * from `seedState` and discards harvest/straw lots minted by a zone commit
 * (FB-06-01), the replay no-op is ignored by its caller (FB-06-02), the
 * incomplete-zone refusal is a TypeError (FB-06-03) and zone composition is not
 * observable (FB-06-04).
 */
const prompt = loadPrompt('extra-prompts/operations/06-zone-commit-farmer.md');

/** The Farm office on its Fields desk with the Zone board visible. */
async function zoneBoard(page: import('@playwright/test').Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Zone board' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A repeated commit of the same zone is a no-op with a clear receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    // The board is honest today: it says no zone is stamped yet and explains
    // that a stamp is idempotent when one exists.
    await expect(
      office.getByText(/Committed zone stamps: none recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no commit verb and no zone sheet, so a repeated commit cannot happen and no "already recorded / nothing changed" receipt is shown - the engine settlement at ZONE_COMPLETE emits no player receipt (results FB-06-02: the helper returns a replay no-op, but its only caller ignores it and re-runs the D/E commit)',
    );
    await expect(office.getByText('Nothing changed.')).toBeVisible();
  });

  test('A zone cannot be committed until its coverage is complete.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    await expect(office.getByText('Z-01').first()).toBeVisible();
    test.fail(
      true,
      'gap: the zone board has no commit action at all, so the incomplete-coverage guard and its remaining-cell count are never rendered (results FB-06-03: the guard exists but throws a TypeError, which would classify as a harness fault)',
    );
    await expect(
      office.getByRole('button', { name: /Commit zone/ }),
    ).toBeVisible();
  });

  test('The field multiplier equals the documented composition of zone factors and can be opened row by row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    // The board publishes each zone weight share in the field...
    await expect(office.getByText('50%').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no field multiplier and no grade breakdown - the zone board shows acres, weight share, rows and settled quality only, and the engine composes the proportional factor privately (results FB-06-04: no per-zone factor or composed multiplier is published; FB-06-01: the inventory side of the same commits is discarded)',
    );
    await expect(office.getByText(/field multiplier/i).first()).toBeVisible();
  });

  test('Spatial health changes once per committed zone, with a before/after shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    await expect(office.getByText(/Nutrient/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Spatial health strip and no before/after health delta on a commit; nutrient quality is a settled cell-kernel mean with no per-commit change (results stage 7: spatial health survives the tick, but the harvest inventory settled in the same call does not - FB-06-01)',
    );
    await expect(
      office.getByRole('heading', { name: /Spatial health/i }),
    ).toBeVisible();
  });

  test('Unavailable factors show an honest unavailable state, never a UI estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    // The board already refuses to guess its unsettled values.
    await expect(
      office.getByText(/not settled|not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the zone board prints "not settled" and "not published" for quality and nutrients, but no factor or multiplier is ever shown as unavailable with the prompt\'s "zone will be recorded" state (results FB-06-04: the composed multiplier and per-zone factors are not published at all)',
    );
    await expect(office.getByText(/zone will be recorded/i)).toBeVisible();
  });

  test('No raw zone id, tool name or JSON appears on a player surface; the zone is picked by name and its id lives only in the details disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    test.fail(
      true,
      'gap: the zone board prints raw zone and field ids as mono table cells (field-desk ZoneBoard) and there is no details disclosure; zones are not pickable by a friendly name (results FB-06-04: committedZones is dropped from the compact observation, so the id is all the player has)',
    );
    await expect(office.getByText(/Technical details/i)).toBeVisible();
  });

  test('The multiplier and health deltas are shown with units ("field multiplier x1.6", "health +2") and a before/after, and the commit button is never disabled without a visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    test.fail(
      true,
      'gap: no multiplier or health delta with units and before/after is rendered, and there is no commit button whose disabled state could explain itself (results FB-06-04: the engine emits ZONE_COMPLETE without the factor or before/after values)',
    );
    await expect(office.getByText(/field multiplier x/)).toBeVisible();
  });

  test('The zone sheet ends in a receipt stage (stamp, deltas, "sealed") with a next action, not a toast after the dialog closes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    test.fail(
      true,
      'gap: there is no zone sheet and no stamped, sealed receipt stage with a next action (results FB-06-04: the commit event carries no multiplier delta to receipt)',
    );
    await expect(office.getByText(/sealed/)).toBeVisible();
  });

  test('A test names the idempotency behaviour: a second commit of the same zone leaves the multiplier and health unchanged and shows "already recorded".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await zoneBoard(page);
    test.fail(
      true,
      'gap: no zone can be committed from the UI, so the idempotent second commit and its "already recorded" receipt cannot be observed; the multiplier and health are not even published on the board (results FB-06-02: idempotency is a helper contract the caller does not honor)',
    );
    await expect(office.getByText(/already recorded/)).toBeVisible();
  });
});
