import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Beneficial-insects farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk with a Beneficials tab; a field
 * card with active-release badges and persistence bars; a beneficial catalog;
 * a release dialog; a spray-conflict warning; a greenhouse bench card for
 * under-cover releases; a season comparison; suggestion cards and
 * journal/inbox lines.
 *
 * Analysis (Partially supported): the Pest desk publishes a release board, a
 * beneficial planner with targets, cost, persistence and a cap, a
 * wasp-versus-lacewing comparison and a spray/release/wait compare, but there is
 * no spray-conflict warning, no persistence timeline, no season comparison, no
 * crop fit, and the release dialog stages neither the guild match nor the
 * suppression factor or expiry.
 *
 * Results (prompt_results/agent-readiness-v6/beneficial-insects-farmer):
 * partially functional; findings 2 medium, 6 low - a lot-backed release charges
 * cash and consumes the lot without writing down its value (BI-01), and
 * beneficials cover only two pest guilds on eight field crops, so under-cover
 * release is dead for typical greenhouse crops (BI-02).
 */
const prompt = loadPrompt('scenario-prompts/61-beneficial-insects-farmer.md');

/** The farm office with the Pest desk open. */
async function pestDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Pests');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The catalog shows target pests, efficacy, cost, persistence and crop fit before a purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    // The release board is real and names its empty state...
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    await expect(
      office.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    // ...but the catalog has no crop fit. The report: "crop fit and a
    // trade-off line are absent."
    test.fail(
      true,
      'gap: the beneficial catalog has no crop or cover fit and no one-line trade-off - only targets, efficacy, cost and persistence rows; BI-02 (Medium): every organism targets soybean aphid and/or corn rootworm and PEST_PROFILES names only eight field crops, so any other crop (including greenhouse vegetables) is refused INCOMPATIBLE_BENEFICIAL; BI-04 (Low): MIN_SUPPRESSION 0.4 never binds because the strongest published efficacy is 0.4',
    );
    await expect(office.getByText(/crop fit/i)).toBeVisible();
  });

  test('An active release shows its guild, factor and days remaining, and expires visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // No release exists, and the surface has no guild/factor badge and no
    // visible expiry state. The report: "no persistence bar and no field-card
    // badges."
    test.fail(
      true,
      'gap: there is no active-release badge with guild, suppression factor and days remaining, and no visible expiry state - only a duration and expiry number on a ledger row; BI-03 (Low): the response suppression passes all profile targets as activePestIds while the view reads only targetPestIds[0], so the readout can disagree with settlement; BI-07 (Low): expired release records are pruned only on the next release and otherwise linger unbounded in field state',
    );
    await expect(
      office.getByRole('region', { name: 'Persistence timeline' }),
    ).toBeVisible();
  });

  test('A spray that would end a release warns before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // No spray dialog names a release it would cancel. The report: "No
    // conflict projection exists."
    test.fail(
      true,
      'gap: no spray dialog names a release it would end - there is no spray/release conflict warning anywhere; the engine does drop current-year releases at spray completion, but only for products whose id starts insecticide- (herbicides and fungicides leave beneficials active), and stamps a 12 h REI',
    );
    await expect(
      office.getByText(/would end your active release/i),
    ).toBeVisible();
  });

  test('A field with no release shows a neutral factor rather than a hidden penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // The board is empty, and the empty state shows no neutral factor - it
    // only reports absence. The report: "a field with no release is
    // deliberately neutral" is not represented.
    test.fail(
      true,
      'gap: with no release the card shows an empty state only - no neutral suppression factor is ever displayed, so a hidden penalty cannot be told apart from neutrality; the engine is deliberately neutral (stage 5: the no-release factor is exactly 1 and a run without releases is bit-identical), so only the readout is missing',
    );
    await expect(office.getByText(/neutral factor/i)).toBeVisible();
  });

  test('Non-target guilds are not shown as suppressed.', async ({ page }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // There is no per-guild suppression readout at all. The report: "non-target
    // guilds and the deliberately neutral no-release field have no
    // representation."
    test.fail(
      true,
      'gap: there is no per-guild suppression readout, so non-target guilds are neither shown nor explicitly left unsuppressed; stage 4 verifies the engine takes the minimum over guilds and never suppresses an unmatched guild, so the neutrality only lacks a display',
    );
    await expect(
      office.getByRole('region', { name: 'Guild suppression' }),
    ).toBeVisible();
  });

  test('The greenhouse release shows its own count and effect, or an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // Greenhouse releases are a bare count on the greenhouse board, with no
    // count, effect or unavailable state here. The report: "Greenhouse
    // releases are a bare count on the greenhouse board."
    test.fail(
      true,
      'gap: there is no greenhouse bench card for under-cover releases - no count, effect or honest unavailable state is shown',
    );
    await expect(
      office.getByRole('region', { name: 'Greenhouse bench' }),
    ).toBeVisible();
  });

  test('The season comparison shows timely, mistimed, repeated and omitted releases on the same axes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // No season comparison exists. The report: "The only comparison is a text
    // note between two species."
    test.fail(
      true,
      'gap: no season comparison of release strategies exists - timely, mistimed, repeated and omitted releases are never shown on the same axes',
    );
    await expect(
      office.getByRole('region', { name: 'Season comparison' }),
    ).toBeVisible();
  });

  test('The release dialog uses pickers for field and beneficial, and a non-matching species is listed with its reason, never silently hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // The planner rows (when profiles exist) mark target chips as covered or
    // not, but the release dialog itself has no pickers or mismatch reason.
    test.fail(
      true,
      'gap: there is no release dialog with field and beneficial pickers, and a non-matching species is never listed with its reason',
    );
    await expect(
      office.getByRole('combobox', { name: /beneficial/i }),
    ).toBeVisible();
  });

  test('The release receipt - species, field, cost, factor, expiry - stays in the dialog until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // No release can be bought here, and the generic receipt has no
    // release-specific block. The report: "no release-specific lines."
    test.fail(
      true,
      'gap: no release receipt exists with species, field, cost, factor and expiry - the generic receipt carries money lines only',
    );
    await expect(
      office.getByRole('region', { name: 'Release receipt' }),
    ).toBeVisible();
  });

  test('Suppression is labelled a factor under current pressure, not a guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // No suppression number is shown, so it is never labelled a factor. The
    // report: "the release path is never labelled a factor-under-pressure."
    test.fail(
      true,
      'gap: no suppression number is shown, so it is never labelled a factor under current pressure rather than a guarantee',
    );
    await expect(
      office.getByText(/factor under current pressure/i),
    ).toBeVisible();
  });

  test('An unpublished persistence shows "not tracked", never zero days.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    // The catalogue parser fills persistence with 0 when the engine publishes
    // none. The report: "which reads as expired."
    test.fail(
      true,
      'gap: an absent persistence is rendered as 0 days (expired) - the "not tracked" state is never distinguished from zero',
    );
    await expect(office.getByText(/not tracked/i)).toBeVisible();
  });

  test('At 360 px the catalog and release dialog have no horizontal overflow, and axe reports no serious or critical violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await pestDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The pest desk fits and scans clean, but there is no Beneficials tab,
    // catalog or release dialog.
    test.fail(
      true,
      'gap: there is no Beneficials tab, catalog or release dialog - only the pest desk can be scanned, and it has no release controls to stack',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('tab', { name: 'Beneficials' }),
    ).toBeVisible();
  });
});
