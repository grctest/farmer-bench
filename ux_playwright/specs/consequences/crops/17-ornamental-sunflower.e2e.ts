import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Consequence audit: ornamental sunflower cut stems - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk sunflower card (stage, GDD,
 * cuts taken, bloom window), the hive card, the irrigation and nitrogen panel,
 * the cooler board, the cutting crew dialog, and the florist settlement
 * screen.
 *
 * Analysis (Partially supported): the shared flower surfaces (cut counter on
 * the field stand card, florist bench with grade mix, vase life, cooler
 * readings, demand headroom and sale gate) already serve ornamental sunflower
 * lots, and the bunch-only sale gates refuse bushel paths, but nothing on the
 * dashboard distinguishes the ornamental sunflower from the oilseed one, and
 * the hive card, three cut windows, sclerotinia rotation note and per-lot
 * cooler flow are missing.
 *
 * Results (prompt_results/consequences/crops/17-ornamental-sunflower): gates
 * 6/10 pass, 2 pass with a defect (5, 8), 2 partial (7, 10); findings 2 high,
 * 2 medium, 2 low.
 */
const prompt = loadPrompt('consequences/crops/17-ornamental-sunflower.md');

/** Open the Crops desk, which carries the crop guide and the stand card. */
async function crops(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Crop desk', { exact: true })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('All three cut windows are gated; a cut outside the window is rejected or priced.', async ({
    page,
  }) => {
    const office = await crops(page);
    // The ornamental crop is a real catalog entry on the crop guide.
    await expect(
      office.getByText('Ornamental sunflowers (cut stems)'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: OS-06 - the three cut windows are gate-only engine logic (flowerCutWindowAllows; cut readiness, window and three-cut limit enforced at booking and completion) and no cut-window deadline notice exists, so the stand card publishes cuts taken and GDD but bloom stage reads "Not published" and the next window is never named',
    );
    await expect(office.getByText(/cut window/i).first()).toBeVisible();
    // The engine counts three cuts a year (expected_cuts_per_year: 3).
    await expect(office.getByText(/\d of 3 cuts|3 cuts/i).first()).toBeVisible();
    await expect(office.getByText(/next window/i).first()).toBeVisible();
  });

  test('Pollination, water and nitrogen stress reach the stem grade.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(
      office.getByRole('heading', { name: 'Pollination overlap' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: pollination rows are colony-keyed, so no hive effect on a sunflower stem grade is shown anywhere - CROP_POLLINATION.sunflower_flowers = [0.5 hives/ac, 0.5 sensitivity] is consumed by canonicalPollinationFactor but never joined to the stand',
    );
    await expect(office.getByText(/stem grade/i).first()).toBeVisible();
    await expect(office.getByText(/0\.5 hives|hive overlap/i).first()).toBeVisible();
  });

  test('No screen shows a bushel, test weight or oilseed price for this crop.', async ({
    page,
  }) => {
    const office = await crops(page);
    await expect(
      office.getByText('Ornamental sunflowers (cut stems)'),
    ).toBeVisible();
    // The bunch unit is enforced engine-side: isFlowerCropId keeps the
    // ornamental crop out of the oilseed pound paths, so no bushel figure is
    // shown for it anywhere the player can route it.
    const sale = await openAction(page, 'florist');
    await expect(
      sale.getByText(/bushel|test weight|oilseed/i),
      'the ornamental sale is bunch-denominated, never bushels or test weight',
    ).toHaveCount(0);
    await expect(sale.getByText(/bunch/i).first()).toBeVisible();
  });

  test('No screen shows a bushel, test weight or oilseed price for this crop. - ornamental identity', async ({
    page,
  }) => {
    const office = await crops(page);
    // Both sunflowers sit side by side on the guide - the confusion is real.
    await expect(office.getByText('Sunflowers', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no card says the ornamental crop is sold by the bunch, so the player cannot tell it apart from the oilseed sunflower even though the bunch-only gate protects the sale silently',
    );
    await expect(office.getByText(/sold by the bunch/i)).toBeVisible();
  });

  test('A cull stem lot is refused at every outlet and disposes once.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      // Gate 8: cull is excluded from florist money and refused as
      // QUALITY_REFUSED (enabling sell_direct); the cull channel is the only
      // outlet, and paid disposal posts once.
      const result = await submitTurn(request, sessionId, [
        {
          name: 'settle_florist_demand',
          args: { cropId: 'sunflower_flowers', quantity: 1 },
        },
      ]);
      expect(
        result.ok,
        'a florist settlement with no saleable bunch lot is refused, never paid',
      ).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Processing records: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the florist bench renders nothing without flower lots, so there is no cull stem gate and no one-time disposal with its cost shown - disposal is 25¢/bunch and must post once',
    );
    await expect(office.getByText(/cull tray/i)).toBeVisible();
  });

  test('The three-cut counter, sclerotinia history, cull grades and demand settlements survive the year boundary.', async ({
    page,
  }) => {
    const office = await crops(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation & calendar' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: OS-01 - a one-year sunflower stand is not expired at the year boundary (advanceFieldCrop expiry requires a perennial; flowerCutCycleForYear resets cutsThisYear while stand_life_years: 1 is not enforced), the crop guide carries no three-cut counter or sclerotinia rotation note, and no year-boundary carryover is shown',
    );
    await expect(office.getByText(/sclerotinia/i).first()).toBeVisible();
    await expect(office.getByText(/carried from year/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; `fs25_boosted` and `hold_flowers` stay in a title.', async ({
    page,
  }) => {
    const office = await crops(page);
    await plainLanguage(page);
    await expect(
      office.getByText(/fs25_boosted|hold_flowers/),
    ).toHaveCount(0);
  });

  test("Plant's date is bounded to days 121-166 with a default inside a window; water, nitrogen, temperature and vase life carry units, and the price is an estimate until settled.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Crop').first()).toBeVisible();
    test.fail(
      true,
      'gap: the plant dialog has no planting-date field at all, so nothing bounds it to days 121-166 or defaults it into one of the three windows',
    );
    await expect(action.getByLabel(/planting day|plant date/i)).toBeVisible();
    // The prompt\'s own bounds and units: days 121-166, 95 lb N/ac, °C, vase days.
    await expect(action.getByText(/day 121/)).toBeVisible();
    await expect(action.getByText(/day 166/)).toBeVisible();
    await expect(action.getByText(/lb N\/ac/)).toBeVisible();
    await expect(action.getByText(/vase life/i)).toBeVisible();
  });

  test('The cut and sale dialogs show window state, cooler space and demand headroom beside the choice, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const cut = await openAction(page, 'harvest');
    await expect(cut.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the cut dialog carries no window state, hive status, cooler space or demand headroom, and the three-cut counter lives on a different card; the receipt is generic - demand is capped per crop/year at 120-480 bunches and one settlement per day, none of it shown beside the choice',
    );
    await expect(cut.getByText(/window|demand headroom|cooler/i).first()).toBeVisible();
    await expect(cut.getByText(/demand headroom/i)).toBeVisible();
    await expect(cut.getByText(/cooler space/i)).toBeVisible();
    await expect(cut.getByText(/in-dialog receipt|settled ticket/i)).toBeVisible();
  });

  test('The hive control, when disabled, states why in text; a test names the visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(
      office.getByRole('heading', { name: 'Pollination overlap' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the hive is never connected to the sunflower stand - no hive control sits on it, so no disabled reason ("no hive booked for this window") with its cost and next booking day is written in text',
    );
    await expect(
      office.getByText(/no hive booked for this window/i),
    ).toBeVisible();
    await expect(office.getByText(/next booking day/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, and axe is clean of serious or critical violations with the sale gate open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'florist');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
