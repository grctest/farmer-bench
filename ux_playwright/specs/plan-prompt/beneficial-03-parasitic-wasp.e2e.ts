import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Parasitic wasp release - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Rootworm in Field 2" card; a planner that
 * explains why the wasp is recommended when rootworm pressure is heavy and only
 * corn is affected; a countdown card with an expiry reminder.
 *
 * Analysis (Partially supported): the wasp is catalogued at 2,600¢/acre, 25 days
 * and 0.4 efficacy targeting corn rootworm, the planner prints those numbers
 * and the crop gate refuses incompatible fields, and a wasp-versus-lacewing
 * note already exists; but the field picker offers every field with no
 * eligibility explanation, the comparison is a prose note rather than a strip
 * with cost, duration and band, the short 25-day window has no warning at
 * release, expired releases have no "Release again" row, and the active release
 * card cannot show "18 of 25 days left".
 */
const prompt = loadPrompt('plan-prompt/beneficial-03-parasitic-wasp.md');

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
  test('A student can tell that the wasp targets only corn rootworm, lasts 25 days and costs 2,600¢/acre.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // The planner row publishes the name, the single target chip, the price
    // and the 25-day persistence.
    await expect(office.getByText('Parasitic wasps').first()).toBeVisible();
    await expect(office.getByText('corn_rootworm').first()).toBeVisible();
    await expect(
      office.getByText(/40% efficacy · \$26\.00\/ac · 25 d/).first(),
    ).toBeVisible();
  });

  test('Fields without rootworm are refused with a clear reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the field picker lists every field, and a non-corn or rootworm-free field only fails at the tool with INCOMPATIBLE_BENEFICIAL or NO_ACTIVE_CROP, rendered as the generic "Incompatible beneficial."',
    );
    await expect(office.getByText(/Wasp targets corn rootworm only/)).toBeVisible();
  });

  test('Total cost and expiry date are shown before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('$26.00/ac')).toBeVisible();
    test.fail(
      true,
      'gap: the planner shows the per-acre rate only - no acres x rate total and no exact expiry date appear before confirmation (untilDay is only shown after a release)',
    );
    await expect(office.getByText(/expires day \d+/)).toBeVisible();
  });

  test('Active releases show days remaining and suppression band.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: days remaining and suppression are engine-computed but not projected - the release state is five bare fields - so "18 of 25 days left" cannot be rendered',
    );
    await expect(office.getByText(/of 25 days left/)).toBeVisible();
  });

  test('The comparison with lacewing teaches the specialist trade-off.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // A prose note compares the two specialists today...
    await expect(
      office.getByText(/Parasitic wasps: 40% efficacy, 2600c\/ac, 25 d/),
    ).toBeVisible();
    await expect(
      office.getByText(/Green lacewings: 30% efficacy, 2200c\/ac, 35 d/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the comparison is one long muted note, not a strip with target chips, cost, duration, efficacy band and a "best when" hint aligned per row',
    );
    await expect(
      office.getByRole('table', { name: /specialist comparison/i }),
    ).toBeVisible();
  });

  test('Cap, duplicate and expiry paths are non-destructive and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/0 of 6/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the cap meter is farm-wide, and expired releases have no row and no "Release again" path - the only reminder is a ≤3-day alert with no UI action',
    );
    await expect(office.getByRole('button', { name: /Release again/ })).toBeVisible();
  });

  test('The post-release scouting result is linked to the release.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no scouting line is annotated with the release - harvest attribution has no release link',
    );
    await expect(turns.getByText(/wasp/i)).toBeVisible();
  });

  test('Corn fields without rootworm are shown as ineligible with a visible reason, never silently missing from the list.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: eligibility is computed only at the tool - the picker lists all fields and shows neither the crop nor a rootworm pressure chip, so an ineligible field is not explained',
    );
    await expect(office.getByText(/not selectable|cannot be released/i)).toBeVisible();
  });

  test('The efficacy band is labelled provisional with provenance, and the suppression floor is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/40% efficacy/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the band is a bare "40% efficacy" - no provisional label, no source line and no floor explanation (MIN_SUPPRESSION = 0.4 appears nowhere in the UI)',
    );
    await expect(office.getByText(/provisional/)).toBeVisible();
  });

  test('A rejected release charges nothing and leaves the existing releases and cash unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns the input state on refusal, but the player has no release surface with a "Nothing charged" receipt to observe it',
    );
    await expect(office.getByText(/Nothing charged/)).toBeVisible();
  });

  test('At 360 px the comparison strip and dialogs do not overflow horizontally, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no comparison strip and no release dialog to open, so their 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Release dialog' }),
    ).toBeVisible();
  });

  test('The release dialog names the single target, the 25-day expiry date and the total, and compares them with lacewing on the same screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('corn_rootworm').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no release dialog with the target, expiry date and total, and the lacewing comparison is a prose note rather than part of the same staged screen',
    );
    await expect(office.getByText(/expires day \d+ \(25 days\)/)).toBeVisible();
  });
});
