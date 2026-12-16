import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Hive-siting-environmental-hazards farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk Site scout map, the site
 * score card, the relocation dialog and the hive detail. Journal alerts when a
 * hazard appears near a hive and after a relocation.
 *
 * Analysis (Partially supported): the Apiary desk ships a per-hive Siting tab
 * (placement, water stress, siting hazard, drift exposure, nearest-target
 * distance, water litres, drift basis) plus the `assess_hive_siting` read and
 * reposition/plan-move verbs, but there is no candidate-site list, no
 * per-hazard score breakdown, no relocation preview with stress or timing, no
 * wind uncertainty, no water setback row and no site-comparison recap.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/hive-siting-environmental-hazards-farmer):
 * verdict Partial; findings 2 high, 7 medium, 4 low.
 */
const prompt = loadPrompt('environmental-prompts/41-hive-siting-environmental-hazards-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Candidate sites show a score with each hazard component.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(
      apiary.getByText(/No hives to site yet\. Place a hive near water and away from spray routes\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no site scout or site score card; the siting tab shows one hazard multiplier per hive with no stock/sprayer/water/neighbour component breakdown - HS-09 keeps the siting code out of every readout and HS-08 leaves the hazard magnitudes uncalibrated',
    );
    await expect(apiary.getByText(/stock route/i)).toBeVisible();
  });

  test('Stock, sprayer, water and neighbour hazards each affect the site.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no per-hazard rows exist; only a single siting hazard factor and a water litre figure are published - results stage 2 has stock 1.5/1/0.25, water 1.5/0.6/0.2 and sprayer 0.375/0/0.15 real engine-side, but HS-04 shows the inputs are caller labels never checked against the landscape and HS-07 scores the same site 5x differently for a missing neighbour',
    );
    await expect(apiary.getByText('Sprayer', { exact: true })).toBeVisible();
    await expect(apiary.getByText('Neighbours', { exact: true })).toBeVisible();
  });

  test('Drift exposure varies by site and is shown with wind uncertainty.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: drift exposure is one multiplier per hive with no site comparison and no wind uncertainty band; HS-05 shows two disagreeing drift models - the persisted factor is the damage roll geometry, not the siting assessment',
    );
    await expect(apiary.getByText(/drift.*(estimate|wind)/i)).toBeVisible();
  });

  test("Relocation previews move stress and timing and clears the old site's hazards.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no relocation dialog and no move-stress or settle-day preview; HS-01 means a plain place never persists the chosen site kind, HS-10 means a move cannot target stock_route or water_point, and HS-13 charges 3 health for an unbriefed first set-down',
    );
    await expect(apiary.getByText(/days to settle/i)).toBeVisible();
  });

  test('Hazards reduce colony strength or honey where the engine applies them.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: the siting hazard multiplier is not attributed to any colony-strength or honey change; no before/after readout exists - results stage 6 confirms it does cut nectar, forage, health and hive value, but HS-06 shows it is a bounded debuff with no mortality and a farm-wide herd debit',
    );
    await expect(apiary.getByText(/hazard.*(strength|honey)/i)).toBeVisible();
  });

  test('The season recap compares site outcomes.', async ({ page }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no per-site rows comparing days occupied, colony outcome or honey; HS-02 finds no 365-day fixed-seed siting run at all - the persona lens only rewrites a static honey lot',
    );
    await expect(recap.getByText(/Apiary sites/i)).toBeVisible();
  });

  test('No raw tool name, JSON or site/hive id appears on a player surface; the relocation dialog shows score before and after, stress and distance before commitment and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the siting card prints the raw colonyId in monospace, and there is no relocation dialog with a before/after score, stress, distance or receipt; HS-01 and HS-10 also mean the site a move targets is not reliably the site that is persisted',
    );
    await expect(apiary.getByText(/score before/i)).toBeVisible();
  });

  test('Every score component is a bounded number with a word level, and an unknown component is labelled, never counted as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: components have no word level ("poor"/"fair"/"good") and no total score; unknown rows print "not published" but are not marked provisional - HS-08 has no calibration for the magnitudes, HS-07 has no agreed neighbour default, and HS-06 always returns allowed: true',
    );
    await expect(
      apiary.getByText(/site score.*\b(poor|fair|good)\b/i),
    ).toBeVisible();
  });

  test("Site and hive choices are pickers with context (current site, worst hazard), and the map's information is equally available as a list.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no site picker or map; the siting tab is a plain list of already-placed hives - HS-03 also makes assess_hive_siting ignore the advertised `site` argument and accept unknown kinds as a safe yard',
    );
    await expect(apiary.getByLabel(/site/i).first()).toBeVisible();
  });

  test('The site card and relocation dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page, 'Siting');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no relocation dialog to open; only the Apiary desk could be measured',
    );
    await expect(page.getByRole('dialog', { name: /relocat|move/i })).toBeVisible();
  });

  test("A test names the behaviour: a move updates the hive's site, starts the settle period, and the score breakdown reconciles with the total.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no move action, no settle period and no score total to reconcile against its components; HS-01 means the hive site can stay stale after placement and HS-10 blocks a move to the hazardous kinds',
    );
    await expect(apiary.getByText(/settle/i)).toBeVisible();
  });
});
