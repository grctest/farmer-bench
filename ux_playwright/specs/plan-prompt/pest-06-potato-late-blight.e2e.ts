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
 * Potato late blight - gameplay UX prompt
 *
 * Where it appears (Guided Farm): potato field card with a single "Active
 * problem: Late blight" card; wet-weather banner; Inbox "Late blight risk high
 * - protect the canopy"; Plan-queue "Spray potatoes"; suggestion "The blight
 * window opens tonight"; harvest warning; journal.
 *
 * Analysis (Partially supported): the late blight profile, $42/acre cost, 70%
 * efficacy, 50% maximum loss, a potato fungicide-window alert and a harvest
 * timing grade all exist, but the prompt's central promise - one unambiguous
 * active potato problem - is broken because PVY and blackleg are rendered as
 * equal, selectable profiles beside late blight with no precedence
 * explanation.
 */
const prompt = loadPrompt('plan-prompt/pest-06-potato-late-blight.md');

/** Open the Pests desk, where the active-problem card and spray live. */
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
  test('A student sees one clear active potato problem and is never confused by double-counting.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no active-problem card - every matching potato profile is listed as an equal chip and row, provisional included, so one problem is never singled out as the charged one',
    );
    await expect(
      pestsDesk.getByRole('heading', { name: /active problem/i }),
    ).toBeVisible();
    await plainLanguage(page);
  });

  test('Late blight is never hidden behind a provisional disease.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: the profile list is flat and the field card publishes only one first-match pestPressure, so nothing proves late blight takes precedence over PVY and blackleg',
    );
    await expect(
      pestsDesk.getByRole('heading', { name: /active problem/i }),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/late blight/i).first()).toBeVisible();
  });

  test('The preview shows $42/acre, window, PHI, buffer and resistance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no protectant preview exists without a standing crop - no "$42/acre x acres" line, and the spray form shows no buffer at all while PHI lives only in the separate label panel',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]\s*\d+/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\bPHI\b/).first()).toBeVisible();
  });

  test('A mistimed spray has an honest outcome.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no spray can be made on the opening farm, and no window met/missed badge is shown anywhere - the window is an alert sentence only',
    );
    await expect(page.getByText(/window (met|missed)/i)).toBeVisible();
  });

  test('The 50% maximum loss is visible as a stake, not a guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: the 50% maximum loss is a sentence in the compare note at most - no stake banner calls it a risk above the compare',
    );
    await expect(pestsDesk.getByText(/up to \d+% loss/i)).toBeVisible();
    await expect(pestsDesk.getByText(/estimate/i).first()).toBeVisible();
  });

  test('Loss reaches grade/yield and every outlet.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no outbreak state exists on the opening farm, and no lot grade or outlet price carries an attributed late-blight loss',
    );
    await expect(
      page.getByText(/late blight cut this lot by \d+ bu/i),
    ).toBeVisible();
  });

  test('The advisory band is never money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 320-degree-day band is drawn - the advisory box depends on a record carrying a GDD field',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('The AI cockpit explains the first-match resolution.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no first-match problem-resolution trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No disease id, tool name or JSON appears on the active-problem card or receipt; provisional entries are always spoken as "provisional".', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: provisional marking exists only as a suffix on a profile chip and a badge in the drawer, never on a per-entry card, and the active-problem card and receipt do not exist without a potato field',
    );
    await expect(
      page.getByRole('heading', { name: /active problem/i }),
    ).toBeVisible();
    await expect(page.getByText(/provisional/i).first()).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; $/acre, hours and days carry units, and the buffer is shown in ft.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a protectant spray, and the only buffer readout is metres on the label panel, never feet',
    );
    await expect(pestsDesk.getByText(/\d+\s*ft\b/)).toBeVisible();
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
  });

  test('Exactly one active problem is named on Review with the price, and the receipt states that provisional risks were not charged.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so Review names no active problem with a price and no receipt states that provisional risks were not charged',
    );
    await expect(
      pestsDesk.getByText(/PVY and blackleg: no charge/i),
    ).toBeVisible();
  });

  test('A missing reading is "not scouted", not 0; a disabled spray names PHI or buffer in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: an unscouted potato field has no "not scouted" state with a last-known time, and no spray control exists to carry a PHI or buffer block',
    );
    await expect(pestsDesk.getByText(/not scouted/i).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the drawer open; a test names the first-match precedence line.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and the first-match precedence line does not exist',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/takes precedence this week/i)).toBeVisible();
  });
});
