import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Lacewing release - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Two pests in Field 5" suggestion card; a
 * treatment planner that highlights lacewing when both targets are present; an
 * active-release card with a 35-day countdown; an expiry reminder.
 *
 * Analysis (Partially supported): lacewings are in the catalogue with both
 * targets (soybean aphid, corn rootworm), 2,200¢/acre, 35 days and 30%
 * efficacy, the Pest desk lists both target chips per beneficial, and a
 * wasp-versus-lacewing comparison note exists; but there is no coverage matrix
 * against the pests actually present, lacewing never wins the crop-protection
 * comparison because it is chosen by highest efficacy per single pest, the
 * release dialog shows no total, expiry or per-field cap, active releases
 * cannot show both targets or days remaining, and there is no target filter,
 * stale-scouting state or per-field batch preview.
 */
const prompt = loadPrompt('plan-prompt/beneficial-02-lacewing.md');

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
  test('A student can identify which two pests lacewing covers and whether both are present in their field.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // Both target chips are listed on the lacewing row...
    await expect(office.getByText('soybean_aphid').first()).toBeVisible();
    await expect(office.getByText('corn_rootworm').first()).toBeVisible();
    test.fail(
      true,
      'gap: no coverage matrix joins a beneficial\'s targets to the pests actually present in the chosen field, so "one release covers both" is never demonstrated against the player\'s field',
    );
    await expect(
      office.getByRole('table', { name: /coverage/i }),
    ).toBeVisible();
  });

  test('The total cost is shown before confirmation with the per-acre basis.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('$22.00/ac')).toBeVisible();
    test.fail(
      true,
      'gap: the planner prints 2,200¢/acre but no release dialog totals acres x rate, and the plan tray lists a chore label and call count only - no per-field totals',
    );
    await expect(office.getByText(/\$22\.00\/ac x \d+ ac =/)).toBeVisible();
  });

  test('Active releases list both targets, days remaining and suppression.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the release state has no targets or days, so the active card cannot list both targets, days remaining or suppression - the engine per-release view is never projected',
    );
    await expect(
      office.getByRole('region', { name: 'Active releases' }),
    ).toBeVisible();
  });

  test('The cap and duplicate rules are explained and non-destructive.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/0 of 6/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the meter counts releases across the whole farm, not one field, and neither the duplicate rule nor a no-charge refusal is explained before submit',
    );
    await expect(office.getByText(/releases used on this field/)).toBeVisible();
  });

  test('Expiry is visible and expired releases stay in history.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/30% efficacy/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no expiry date is shown before a release, there is no history table, and the band is a bare percentage with no provisional tag or suppression-floor explanation',
    );
    await expect(office.getByText(/provisional/)).toBeVisible();
    await expect(office.getByText(/some pressure may remain/i)).toBeVisible();
  });

  test('The comparison with a spray covers cost, duration and target breadth.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // The wasp-versus-lacewing note already lines the two up in prose...
    await expect(
      office.getByText(/Green lacewings: 30% efficacy, 2200c\/ac, 35 d/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the only comparison is an 11 px prose note (wasp versus lacewing), and the crop-protection drawer picks the single highest-efficacy beneficial per pest, so lacewing never wins even when it is the only option covering both',
    );
    await expect(
      office.getByRole('table', { name: /specialist comparison/i }),
    ).toBeVisible();
  });

  test('The post-release scouting result is linked to the release in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no scouting line is annotated with the release that was active - loss attribution has no release link',
    );
    await expect(turns.getByText(/lacewing/i)).toBeVisible();
  });

  test('The dialog names both targets and marks which are actually present in the field before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/0 of 6/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no release dialog, and no target filter or present-pest list - the planner shows all four species on every field',
    );
    await expect(office.getByText(/present/i).first()).toBeVisible();
  });

  test('A stale scouting report disables the release with a visible reason and a scout action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(
      office.getByRole('button', { name: 'Guided triage' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no scouted day is exposed to the picker, so staleness cannot be detected or shown, and refusals fall back to generic code-to-words copy',
    );
    await expect(office.getByText(/scouting is stale/i)).toBeVisible();
  });

  test('At 360 px the coverage matrix and dialogs do not overflow horizontally, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no coverage matrix and no release dialog to open, so their 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Release dialog' }),
    ).toBeVisible();
  });

  test('A student can identify which two pests lacewing covers and whether both are present in their field. - it never guarantees a target that is absent', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    // Today the comparison is honest that coverage depends on the pest found...
    await expect(
      office.getByText(/Pick by the pest actually scouted, not by price alone/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage matrix or present-target marking, so the guarantee cannot be checked against a field that has only one of the two targets',
    );
    await expect(office.getByText(/covers both/i)).toHaveCount(0);
  });

  test('The per-acre price and total are shown together for a single release and per field in a batch.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText('$22.00/ac')).toBeVisible();
    test.fail(
      true,
      'gap: only the per-acre rate is shown - there is no total for a single release and no per-field rows with totals in the plan tray',
    );
    await expect(office.getByText(/\$22\.00\/ac x \d+ ac =/)).toBeVisible();
  });

  test('The 35-day window appears as an exact expiry date, and the suppression band is labelled provisional with its floor explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pests(page);
    await expect(office.getByText(/35 d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the 35-day persistence is a bare "35 d" - no exact expiry date, no provisional band label and no suppression-floor explanation',
    );
    await expect(office.getByText(/expires day \d+/)).toBeVisible();
    await expect(office.getByText(/some pressure may remain/i)).toBeVisible();
  });
});
