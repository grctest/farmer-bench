import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: sunflower - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk sunflower field page (stage,
 * head fill, moisture), the hive booking card with bloom timing, the
 * Sclerotinia risk card that names the dry-bean predecessor, the bird-exposure
 * note, the pound-based sale gate and the self-heating bin page.
 *
 * Analysis (Partially supported): the field risk strip already shows
 * sunflower's pollination factor, shortfall and bloom-spray hive hazard, the
 * apiary desk lists hive bloom overlap and settlement risk, and the sale lot
 * passport shows moisture, mycotoxin and heating risk; but the hive booking has
 * no bloom deadline or cost preview, the pound-based accounting is not carried
 * through the field flow or the sale family, the Sclerotinia rotation memory is
 * absent, and the Oct 1-Nov 10 harvest window is unread.
 *
 * Results (prompt_results/consequences/crops/07-sunflower): overall Partially
 * functional; gates 2, 3 and 9 functional (1, 4-8 and 10 partial); findings
 * 2 high, 7 medium, 3 low - sell_spot scheduleHaul books a pound oilseed lot's
 * pounds as bushels (F1), a failed identity-preserved lot settles at zero
 * payable (F2) and the on-farm dryer refuses pound oilseed lots (F5).
 */
const prompt = loadPrompt('consequences/crops/07-sunflower.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Yield, price and tickets are in pounds and ¢/lb, never bushels.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The crop catalog already speaks pounds for sunflower seed.
    await expect(office.getByText('Sunflowers').first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 - no pound-based yield, price or ticket exists in the field flow, the sale family mislabels a lb lot as "Sell livestock", and scheduleHaul books a pound lot\'s pounds as bushels (2,200 lb becomes 2,200 bu with a 33,000c handling fee instead of 1,100c)',
    );
    await expect(office.getByText(/¢\/lb/).first()).toBeVisible();
    // Pounds are the unit: the ceiling is 2,200 lb/ac, never a bushel figure.
    await expect(office.getByText(/2,200 lb\/ac/).first()).toBeVisible();
  });

  test('The hive card shows the pollination boost, cost and bloom deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: F12 - the hive surface stops at a chip: required hives and the enabling tool are unread, with no bloom date, cost or boost preview, and pollination settles only as a price factor that is not disclosed in the harvest report',
    );
    await expect(office.getByText(/pollination boost/i)).toBeVisible();
    await expect(office.getByText(/bloom deadline/i)).toBeVisible();
  });

  test('A bloom spray shows the bee hazard.', async ({ page }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: F7 - the bee hazard only appears when the engine publishes a bloom-spray event on the risk strip; no spray dialog warns before commit, and there is no crop-bound fungicide-window alert even though harvest uses the dry-bean window',
    );
    await expect(office.getByText(/bee hazard/i).first()).toBeVisible();
  });

  test('A dry-bean predecessor raises Sclerotinia pressure visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: F6 - no Sclerotinia surface exists: the shared-host note is only in a dry-bean tool output, the rotation hint never mentions it, and an unharvested sunflower field leaves no successor carryover penalty',
    );
    await expect(office.getByText(/Sclerotinia/i).first()).toBeVisible();
  });

  test('A damp lot shows self-heating risk before the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: F8/F5 - the bin strip omits the mycotoxin index, days held and the oilseed self-heating note; heating is only a flag once true, oilseed storage risk uses grain-generic moisture rather than the 8-10% catalog band, and the on-farm dryer refuses pound oilseed lots',
    );
    await expect(office.getByText(/self-heating/i).first()).toBeVisible();
  });

  test('Sclerotinia pressure and rotation interval survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: F6 - no pathogen-pressure or rotation-interval carry line is shown; rotation history is current-run only and the unharvested marker is never written',
    );
    await expect(office.getByText(/year boundary/i)).toBeVisible();
    await expect(office.getByText(/interval/i).first()).toBeVisible();
  });

  test('Hive booking is a bounded stepper with a default, a unit and the cost and boost previewed together.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no hive-booking control on the field page at all - only apiary rows on another desk.',
    );
    await expect(
      office.getByRole('spinbutton', { name: /hives/i }),
    ).toBeVisible();
    await expect(office.getByText(/cost/i).first()).toBeVisible();
    await expect(office.getByText(/boost/i).first()).toBeVisible();
  });

  test('A specialty-oil outlet that cannot take the lot is disabled with its reason in text, and a fallback is always selectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The produce guide already lists the outlets it has.
    await expect(office.getByText(/Outlets:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 - there is no specialty-oil outlet row and no fallback selector on any sunflower sale surface, and the failed identity-preserved path settles a sunflower lot at zero payable',
    );
    const outlet = office.getByRole('combobox', { name: /outlet/i });
    await expect(outlet).toBeVisible();
    await expect(
      office.getByRole('option', { name: /specialty oil.*(cannot|needs)/i }),
    ).toBeDisabled();
    await expect(office.getByRole('option', { name: /crush/i })).toBeEnabled();
  });

  test('Every sale receipt shows pounds x ¢/lb and never a bushel conversion.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: F1/F2 - no pound-based sale receipt exists, so pounds x ¢/lb is never shown and the bushel conversion cannot be proven absent.',
    );
    await expect(office.getByText(/lb × ¢\/lb|pounds ×/i).first()).toBeVisible();
  });

  test('The pollination boost is labelled an estimate before booking and replaced by settled pounds after harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: F12 - the pollination lift is a settled-looking chip with no estimate label, and no settled pounds replace it after harvest.',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('The hive card and sale gate have no horizontal overflow at 360 px and are axe serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither the hive card nor the sunflower sale gate exists, so their 360 px reflow and axe state cannot be checked.',
    );
    await expect(
      page.getByRole('region', { name: /hive|sale gate/i }),
    ).toBeVisible();
  });
});
