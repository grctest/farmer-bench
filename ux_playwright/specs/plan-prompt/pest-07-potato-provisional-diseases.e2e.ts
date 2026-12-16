import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Potato PVY and blackleg (provisional) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): potato field card secondary line "Other
 * potato risks: PVY (provisional), Blackleg (provisional)"; Inbox only for
 * real events; Records -> Pest encyclopedia entries; suggestion "Learn about
 * potato virus Y".
 *
 * Analysis (Partially supported): the two diseases exist as distinct
 * provisional profiles and the spray path is honestly refused, but the player
 * never gets a dedicated entry for each disease, a labelled reference-cost
 * card, a $0 potato receipt, a feedback capture, or an AI no-settlement trace.
 *
 * Results (prompt_results/entity-readiness/crops/potato): partially functional;
 * POT-06 confirms PVY and blackleg are advisory profiles (provisional: true)
 * with no persisted pressure channel to grade and no spray-window rule, while
 * late blight keeps the only potato window; overall 1 high, 5 medium, 4 low.
 */
const prompt = loadPrompt('plan-prompt/pest-07-potato-provisional-diseases.md');

/** Open the Pests desk, where the provisional entries and late blight live. */
async function pests(page: Page) {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop protection', exact: true }),
  ).toBeVisible();
  return office;
}

/** The sentence the Crop protection drawer shows when no crop is standing. */
const NO_PROFILE =
  'No standing crop has a pest profile yet. Plant a crop, then scout to start the pressure record.';

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student sees PVY and blackleg as two distinct entries with distinct profiles.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: the Pest desk has no per-disease entry card - PVY and blackleg appear only as small chips inside the field profile list, so they cannot be opened side by side as two distinct profiles; POT-06 confirms the two profiles exist separately but stay advisory with no grade channel',
    );
    await expect(pestsDesk.getByText(/potato virus Y/i)).toBeVisible();
    await expect(pestsDesk.getByText(/blackleg/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('Each is clearly marked provisional wherever it appears.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: provisional marking is a suffix on a profile chip and a drawer badge, never a ribbon on a per-entry card, and the AI trace carries no provisional mark',
    );
    await expect(
      pestsDesk.getByRole('heading', { name: /^Provisional -/ }),
    ).toBeVisible();
  });

  test('Late blight is the active potato problem and is never shadowed.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no potato field or active-problem card exists on the opening farm, so late blight precedence is not stated anywhere',
    );
    await expect(
      pestsDesk.getByText(/late blight takes precedence/i),
    ).toBeVisible();
  });

  test('No phantom loss, charge or resistance is applied for a provisional disease.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no provisional disease is tracked as an entry, so no "no settlement applied" statement or zero-charge line exists to show that nothing was applied; the engine genuinely has no settlement path for either profile (POT-06), so the honest line is available but unrendered',
    );
    await expect(pestsDesk.getByText(/no settlement applied/i)).toBeVisible();
  });

  test('The UI explains the difference between documented and simulated risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no provisional notice explains documented versus simulated risk anywhere in the desk',
    );
    await expect(
      page.getByText(/documented .*simulated|simulated .*documented/i),
    ).toBeVisible();
  });

  test('Any future promotion of a disease is announced and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: there is no promotion path or changelog note for a provisional disease - nothing announces a status change to the player',
    );
    await expect(
      page.getByText(/promoted|no longer provisional/i).first(),
    ).toBeVisible();
  });

  test('Rejections and no-ops are specific and non-destructive.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no provisional-disease action can be attempted, so no specific no-op message is rendered',
    );
    await expect(page.getByText(/no loss applied/i)).toBeVisible();
  });

  test('No disease id, internal code or JSON appears on the cards; each reference figure is labelled "reference only - not charged" in text.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no PVY or blackleg card exists, so its reference cost, efficacy and loss figures carry no "reference only - not charged" label',
    );
    await expect(
      page.getByText(/reference only - not charged/i).first(),
    ).toBeVisible();
    await noEngineIds(page);
  });

  test('The feedback field is bounded to a stated maximum with a live counter, and its confirmation stays on screen until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: the pest desk has no feedback control, character counter or dismissible confirmation',
    );
    await expect(
      pestsDesk.getByRole('textbox', { name: /feedback/i }),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\d+ \/ \d+/)).toBeVisible();
  });

  test('The potato receipt names late blight as the active problem and shows $0 for PVY and blackleg.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no potato spray can be run and the generic receipt reports only what the engine settled, so no receipt names late blight as active and shows $0 for PVY and blackleg; POT-06 means the $0 is true - neither provisional profile can settle a charge',
    );
    await expect(pestsDesk.getByText(/\$0 .*PVY|PVY.*\$0/i)).toBeVisible();
  });

  test('"Not yet simulated" is used instead of 0% loss; the Provisional ribbon is text, not colour.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no provisional entry states a loss at all, so "not yet simulated" is never used in place of a zero, and there is no text ribbon; POT-06 records that grade effects for PVY and blackleg are explicitly not claimed in source',
    );
    await expect(pestsDesk.getByText(/not yet simulated/i)).toBeVisible();
    await expect(pestsDesk.getByText(/^Provisional$/).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with an entry open; a test names the no-settlement badge.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no provisional entry opens, and no no-settlement badge exists to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/no settlement/i).first()).toBeVisible();
  });
});
