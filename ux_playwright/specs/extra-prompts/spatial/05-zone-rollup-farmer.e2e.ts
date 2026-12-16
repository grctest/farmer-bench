import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../../support/probes.ts';

/**
 * Zone-rollup farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the field card's zone list and quality
 * chips, the field quality gauge, the Holdings NAV breakdown and the Season
 * report's Rollup evidence card.
 *
 * Analysis (Partially supported): the Zone board shows per-zone acres, weight
 * share, strip rows and cells, settled quality and burn-adjusted nutrient
 * quality, and the Finance desk reconciles NAV into labelled buckets, but zone
 * values never reach NAV and no zone action previews its field-quality or NAV
 * delta.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer):
 * PARTIAL; findings 3 medium, 2 low - the cell -> zone -> field -> NAV chain is
 * live and acre-weighted (the audit corrects the premise that acreage
 * weighting was replaced by arithmetic means), but zone means average the full
 * footprint rather than worked cells (M1), qDayForCell is a dead duplicate
 * (M2), zone scalars are rolled up only for a reader (M3), empty zones default
 * to quality 1 (L1) and zone stands without valuation contribute zero (L2).
 */
const prompt = loadPrompt('extra-prompts/spatial/05-zone-rollup-farmer.md');

/** Close a one-day season so the Season report's evidence card can be read. */
async function finishSeason(page: Page): Promise<void> {
  await startFarm(page, { days: 1 });
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await expect(sleep).toBeVisible();
  await sleep.getByRole('button', { name: 'Next morning' }).click();
  await expect(page.getByRole('dialog', { name: 'Season recap' })).toBeVisible();
}

/** Open the Fields desk on the Zone board. */
async function zoneBoard(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Zone board')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Zone means are acreage- or worked-area weighted, and the weight share is visible.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    await expect(office.getByText(/field quality is weighted by acres/)).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Weight' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Acres' })).toBeVisible();
  });

  test('A small high-quality zone does not outweigh a large low-quality zone in field quality.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    // The weight-share column is the mechanism that makes this true.
    await expect(office.getByRole('columnheader', { name: 'Weight' })).toBeVisible();
    test.fail(
      true,
      'gap: the zone table shows weight shares but no uneven-zone comparison or warning that a small high-quality zone cannot outweigh a large low-quality one; the engine rollup is acre-weighted (stage 4), only the explanation is missing',
    );
    await expect(office.getByText(/cannot outweigh/)).toBeVisible();
  });

  test('Zone crop value appears in the NAV breakdown and the total.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown lists asset and liability buckets only; no zone crop value is projected into it or the total. zoneCropValues is consumed by scoreFarmRun per zone acre (stage 5-6), but L2 (Low): a zone stand without valuation contributes zero to it',
    );
    await expect(office.getByText(/Zone crop value/)).toBeVisible();
  });

  test('A changed zone moves field quality and NAV by the shown weighted amount in the same run.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    await expect(office.getByText(/weighted by acres/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no zone action with a previewed field-quality and NAV delta, so a change cannot be reconciled against the shown weighted amount; the engine chain qDayRollup -> qDayByZone -> zoneCropValues -> NAV is live, but nothing previews it',
    );
    await expect(office.getByText(/field-quality delta/i).first()).toBeVisible();
  });

  test('Empty zones are neutral and labelled, and unavailable zone values are never shown as zero.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    // The table caption scopes every cell to published values only.
    await expect(
      office.getByText('Per field · only values the observation publishes'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unavailable zone quality prints "not settled" but an unavailable weight prints "not published" with no date, and the neutral note is conditional on a zero-row zone existing; L1 (Low): the engine treats an empty or unsampled zone as quality 1 and prices it at full quality, not as a neutral zero-contribution',
    );
    await expect(
      office.getByText(/No cells in this zone - it contributes nothing to the mean/),
    ).toBeVisible();
  });

  test('Evidence rows are pass, fail or unavailable.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no Rollup evidence card, and the Spatial evidence rows read "reported"/"not reported" instead of pass/fail/unavailable',
    );
    await finishSeason(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    const spatial = recap.locator('section', { hasText: 'Spatial evidence' });
    await expect(spatial.getByText('Roll-up cache')).toBeVisible();
    await expect(spatial.getByText(/^(pass|fail|unavailable)$/).first()).toBeVisible();
  });

  test('Zone quality, acres and weight share are bounded numbers with units, and the sort control is a select with a visible current value.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    await expect(office.getByRole('columnheader', { name: 'Weight' })).toBeVisible();
    test.fail(
      true,
      'gap: acres have no unit, weight is a bare percentage, and the zone table has no sort select at all',
    );
    await expect(office.getByRole('combobox', { name: /sort/i })).toBeVisible();
  });

  test('The deal (field-quality delta, NAV delta, cost) is visible before a zone action commits, and the result ends in a receipt with the settled values.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: zone actions have no preview of field-quality delta, NAV delta and cost, and no in-card receipt with settled values',
    );
    await expect(office.getByText(/field-quality delta/i).first()).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('No zone id, cell index or raw field name appears on the zone card or the NAV breakdown; ids live in a details disclosure.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    test.fail(
      true,
      'gap: the zone table prints raw field ids and zone ids in monospace on the card face rather than in a details disclosure',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('At 360 px the zone table has no horizontal overflow, the controls are 44 px, and axe is clean on the field card. - axe and overflow', async ({
    page,
  }) => {
    await zoneBoard(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('At 360 px the zone table has no horizontal overflow, the controls are 44 px, and axe is clean on the field card.', async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    await page.setViewportSize({ width: 360, height: 740 });
    test.fail(
      true,
      'gap: the twelve-column zone table scrolls inside its max-h-80 container instead of stacking, and its controls are size="sm" at 28 px',
    );
    const overflow = await office
      .getByRole('table')
      .first()
      .evaluate((table) => table.scrollWidth - table.clientWidth);
    expect(overflow, 'the zone table must not scroll sideways').toBeLessThanOrEqual(1);
  });

  test("A test names the behaviour: halving a zone's acres halves its weight share and its pull on field quality.", async ({
    page,
  }) => {
    const office = await zoneBoard(page);
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: zones are engine geometry with no resize action, and the table shows a static weight share with no before/after weighting to compare',
    );
    await expect(office.getByText(/weight share.*before.*after/i)).toBeVisible();
  });
});
