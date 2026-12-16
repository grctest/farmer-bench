import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Lady beetle release - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a scouting-driven suggestion card; a
 * treatment planner comparing lady beetles with sprays; a "Release confirmed"
 * card with days remaining; an expiry reminder.
 *
 * Analysis (Partially supported): the Pest desk already lists lady beetles in
 * a release planner with 1,800¢/acre, 30 days and 35% efficacy, offers a
 * spray-versus-release comparison in the crop-protection drawer for soybean
 * aphid, and the release tool enforces the six-release cap and the same-day
 * duplicate rule; but the active-release card cannot name the species, field,
 * days remaining or amount paid, the cap meter counts releases across the whole
 * farm instead of one field, the efficacy is shown without a provisional tag or
 * suppression floor, and the lot picker offers every inventory lot rather than
 * only beneficial lots.
 *
 * Results (prompt_results/entity-readiness/beneficial/lady-beetle): partially
 * functional; findings 0 critical, 0 high, 1 medium, 4 low - settlement applies
 * the release only when the settled pest profile is soybean aphid while the
 * tool result reports suppression 0.65 (LB-01); the per-acre charge ignores a
 * consumed per-each lot (LB-02), the window is 31 days and clamps at year end
 * (LB-04) and no expiry alert fires (LB-05).
 */
const prompt = loadPrompt('plan-prompt/beneficial-01-lady-beetle.md');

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
  test('A student can go from a scouting report to a confirmed release without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // Scouting records and the triage verb are real...
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided triage' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the scouting report has no "Treat" step into a release dialog - the planner rows are read-only with no Release control; the engine path itself is real (release_beneficials validates and charges, and suppression reaches harvest settlement)',
    );
    await expect(
      office.getByRole('region', { name: 'Release dialog' }),
    ).toBeVisible();
  });

  test('The release preview states the per-acre price, the acres and the total before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // The planner does print the catalogue rate...
    await expect(office.getByText('$18.00/ac')).toBeVisible();
    test.fail(
      true,
      'gap: the planner lists 1,800¢/acre but never states acres or a computed total before any confirmation; the engine charges `max(1, round(field.acres * 1800))` and returns `priceBasis: "per_acre"` with the acres',
    );
    await expect(office.getByText(/\$18\.00\/ac x \d+ ac =/)).toBeVisible();
  });

  test('Active releases are visible with target pest, days remaining and suppression band.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the release state carries only five fields (id, beneficialId, released year/day, untilDay), so no active-release card can show the species, target, days remaining or suppression band; the engine already computes that view in `activeBeneficialReleaseView` (daysRemaining, suppression, enablingTool) but no protocol type or UI consumes it',
    );
    await expect(
      office.getByRole('region', { name: 'Active releases' }),
    ).toBeVisible();
  });

  test('The six-release cap and same-day duplicate are explained, non-destructive and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // A cap badge is rendered...
    await expect(office.getByText(/0 of 6/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the cap meter divides all farm releases by the per-field maximum while the engine counts per field (MAX_BENEFICIAL_RELEASES_PER_FIELD = 6), and no same-day duplicate message or recovery link is rendered before submit - the duplicate is only a post-submit PRECONDITION_FAILED/DUPLICATE_RELEASE',
    );
    await expect(office.getByText(/releases used on this field/)).toBeVisible();
    await expect(office.getByText(/already released .* today/i)).toBeVisible();
  });

  test('The efficacy band is labelled provisional with its provenance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // The efficacy is printed bare...
    await expect(office.getByText(/35% efficacy/)).toBeVisible();
    test.fail(
      true,
      'gap: the band is a bare "35% efficacy" - no "provisional estimate" tag and no source line, although the provenance id `beneficial-lady-beetle-release-band` exists in the engine',
    );
    await expect(office.getByText(/provisional estimate/)).toBeVisible();
  });

  test('Expired releases remain inspectable in history.', async ({ page }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no release history table exists - an expired release has nowhere to stay inspectable; LB-05 shows there is in fact no expiry alert at all, only poll-only `daysRemaining` disclosure',
    );
    await expect(
      office.getByRole('region', { name: /release history/i }),
    ).toBeVisible();
  });

  test('The harvest result can be traced back to the release in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: loss attribution sums factors on linked records, and a release record carries no harvest link, so no harvest line traces back to the release; LB-01 also means the suppression may never settle even when the release was paid for',
    );
    await expect(turns.getByText(/beneficial/i)).toBeVisible();
  });

  test('The release dialog states the per-acre price, the acres and the computed total as one sentence, and the total updates when the field changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('$18.00/ac')).toBeVisible();
    test.fail(
      true,
      'gap: there is no release dialog and no computed-total sentence - the planner only prints a per-acre rate, and acres default to 0 when the field record has none',
    );
    await expect(office.getByText(/\$18\.00\/ac x \d+ ac = \$/)).toBeVisible();
  });

  test('The cap meter and the exact expiry date are visible before confirmation, and a refused release charges nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/0 of 6/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the cap is shown farm-wide, but no exact expiry date is visible before a release because there is no release dialog, and the no-charge refusal is not surfaced; LB-04 makes the window inclusive (31 days) and clamps it at day 365',
    );
    await expect(office.getByText(/expires day/)).toBeVisible();
  });

  test('The suppression band is always labelled "provisional estimate" with its provenance, and the card never promises elimination.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/35% efficacy/)).toBeVisible();
    test.fail(
      true,
      'gap: the band is a bare percentage with no provisional label, provenance or residual-pressure note - the suppression floor (MIN_SUPPRESSION = 0.4, so the strongest single release gives a 0.65 factor) is explained nowhere.',
    );
    await expect(office.getByText(/some pressure may remain/i)).toBeVisible();
  });

  test('A field with a missing acreage or an unbound lot is explained, not silently released or read as 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: field choices default a missing acreage to 0, and the optional lot picker lists every inventory lot instead of only beneficial lots - neither is explained; LB-02 also charges the per-acre band while consuming a per-each lot',
    );
    await expect(office.getByText(/acres not available/i)).toBeVisible();
  });

  test('At 360 px the planner and release dialog do not overflow horizontally, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no release dialog to open, so its 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Release dialog' }),
    ).toBeVisible();
  });
});
