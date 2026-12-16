import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Predatory mite release - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Leaf spots in Field 4" card under disease
 * pressure; a planner that explains the living-control option; a countdown
 * card; an expiry reminder.
 *
 * Analysis (Partially supported): predatory mites are catalogued at 2,000¢/acre,
 * 28 days and 0.25 efficacy targeting gray leaf spot, and the crop-protection
 * comparison can line them up against the generic spray for a gray leaf spot
 * profile; but the release is offered from the same pest list as insects with
 * only a small kind badge, no disease-pressure card exists, there is no
 * fungicide-specific comparison with residue notes, no steady-versus-improved
 * outcome copy or severity history, and a missing severity reading does not
 * block the release.
 *
 * Results (prompt_results/entity-readiness/beneficial/predatory-mite):
 * partially functional; findings 0 critical, 0 high, 1 medium, 4 low - the
 * release profile actually targets corn_rootworm, not the prompt's gray leaf
 * spot (identity drift), and settlement applies it only when that profile
 * settles while the result reports suppression 0.75 (PM-01); the per-acre
 * charge ignores a consumed per-each lot (PM-02), the window is 29 days and
 * clamps at year end (PM-04) and no expiry alert fires (PM-05).
 */
const prompt = loadPrompt('plan-prompt/beneficial-04-predatory-mite.md');

/** Open the Pests desk, where the beneficial release planner lives. */
async function pests(page: Page): Promise<Locator> {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Beneficial releases' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell that predatory mites target gray leaf spot, a disease, and not insects.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // The mite row does publish its target and profile...
    await expect(office.getByText('Predatory mites').first()).toBeVisible();
    await expect(office.getByText('gray_leaf_spot').first()).toBeVisible();
    test.fail(
      true,
      'gap: gray leaf spot sits in the same "Pest & scouting records" list and the same "Crop protection" drawer as aphids and rootworm, distinguished only by a small kind badge - there is no disease-pressure card; the results also record an identity drift: BENEFICIAL_PROFILES.predatory_mite targets corn_rootworm, not gray_leaf_spot',
    );
    await expect(
      office.getByRole('region', { name: /Gray leaf spot.*disease/i }),
    ).toBeVisible();
  });

  test('The efficacy band is shown as provisional and lower than the chemical alternative, with provenance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/25% efficacy/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the band is a bare "25% efficacy" with no provisional label, no provenance and no comparison with the fungicide band - the lowest band is not framed as such; the profile is 0.25 efficacy, 2,000 c/acre, 28 days, or a `max(0.4, 0.75) = 0.75` suppression factor',
    );
    await expect(office.getByText(/lower than the fungicide/i)).toBeVisible();
  });

  test('The total cost and 28-day expiry are visible before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('$20.00/ac')).toBeVisible();
    test.fail(
      true,
      'gap: the planner shows the per-acre rate only - no acres x rate total and no 28-day expiry date appear before confirmation; the engine charges `max(1, round(acres * 2000))`',
    );
    await expect(office.getByText(/expires day \d+/)).toBeVisible();
  });

  test('Active releases and expired history are both inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the release state cannot carry a target disease, days remaining or suppression, and there is no history table for expired releases; the active view exists in the engine but is not projected',
    );
    await expect(office.getByRole('region', { name: /history/i })).toBeVisible();
  });

  test('Cap, duplicate and cash errors are specific and non-destructive.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/0 of 6/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the cap is farm-wide (the engine cap is MAX_BENEFICIAL_RELEASES_PER_FIELD = 6), and the duplicate, cap and cash refusals read as generic code-to-words copy with no specific field or recovery link',
    );
    await expect(office.getByText(/already released .* today/i)).toBeVisible();
  });

  test('The follow-up severity result distinguishes stable from improved.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: there is no severity history and no outcome strings, so a flat result cannot be told apart from an improvement; PM-01 can also make the paid release inert at settlement',
    );
    await expect(turns.getByText(/held steady/i)).toBeVisible();
  });

  test('The release is linked to the harvest outcome in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: harvest attribution has no release link, so no harvest line names the mite release; the suppression only reaches quality when the target profile settles',
    );
    await expect(turns.getByText(/predatory mite/i)).toBeVisible();
  });

  test('The dialog identifies gray leaf spot as a disease and never presents the mite as an insect predator.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('gray_leaf_spot').first()).toBeVisible();
    test.fail(
      true,
      'gap: the release card reads "Release Predatory mites" with no disease wording, and the mite shares the insect pest list - "Living control (disease)" appears nowhere; source targets a pest (corn_rootworm), so the disease framing cannot be honest until the identity is reconciled',
    );
    await expect(office.getByText(/Living control \(disease\)/)).toBeVisible();
  });

  test('A flat severity result is reported as "held steady", never as an improvement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no severity reading is kept, so neither "held steady" nor "improved" can be produced - the flat-result risk is unaddressed; the history must keep before/after numbers, never round a flat result up',
    );
    await expect(office.getByText(/Severity held steady/)).toBeVisible();
  });

  test('A missing severity reading blocks the release with a visible reason and a scout action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the field picker lists all fields, so a missing severity reading blocks nothing - the refusal only happens at the tool with a generic code (NO_ACTIVE_CROP or INCOMPATIBLE_BENEFICIAL)',
    );
    await expect(
      office.getByRole('button', { name: /Scout field health/i }),
    ).toBeVisible();
  });

  test('At 360 px the disease card and dialogs do not overflow horizontally, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no disease card and no release dialog to open, so their 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: /Gray leaf spot/ }),
    ).toBeVisible();
  });

  test('The lower provisional band and the 28-day expiry are visible beside the fungicide comparison before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/25% efficacy/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no fungicide comparison with the mite band beside it exists, and the 28-day expiry is not shown before confirmation; PM-04 makes the window inclusive (29 days) and clamps it at day 365',
    );
    await expect(office.getByText(/lower than the fungicide/i)).toBeVisible();
    await expect(office.getByText(/expires day \d+/)).toBeVisible();
  });
});
