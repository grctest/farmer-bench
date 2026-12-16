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
 * Consequence audit: canola - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk canola field page (stand near
 * 0.65, stage, moisture), the fine-seed planting card with the 5.5 lb/ac rate,
 * the crusting card, the hive booking card, the pod-shatter card, the
 * rotation-credit card that explicitly says "no legume credit", and the
 * small-seed bin page.
 *
 * Analysis (Partially supported): canola's 5.5 lb/ac seed rate appears on the
 * crop card, crust loss is a field chip and a stand-card row, the pollination
 * chip and bin-heating flags exist, and the rotation hint already says an
 * oilseed after soybeans "fixes no nitrogen of its own"; but the 0.65 expected
 * stand is never stated as normal, the no-legume-credit lesson is conditional
 * and buried, the hive bloom deadline is missing, pod shatter is computed but
 * unread, the small-seed self-heating page is thin, and the Jul 25-Aug 15
 * harvest window is unread.
 *
 * Results (prompt_results/consequences/crops/08-canola): overall Partially
 * functional; gates 1-7 and 9 functional (3 with a composition caveat; 8 and 10
 * partial); findings 3 medium, 2 low - a signed specialty contract does not
 * satisfy the harvest buyer-contract check (K1), oilseed storage thresholds
 * ignore the 8-10% catalog safe band (K2) and the generic and canola-specific
 * shatter curves compose without a pinned product (K3).
 */
const prompt = loadPrompt('consequences/crops/08-canola.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the catalog Plant dialog for one crop and return it. */
async function plantDialog(page: Page, crop: string): Promise<Locator> {
  const office = await cropsDesk(page);
  await office.getByRole('button', { name: `Plant ${crop}` }).click();
  const action = page.getByRole('dialog').last();
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The 5.5 lb/ac seed rate and 0.65 expected stand are shown, not replaced by row-crop defaults.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The tiny seed rate is published in pounds, never implied.
    await expect(office.getByText('5.5 lb/ac').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine applies the 0.65 final stand at planting and publishes it as the replant target, but it is not projected to the card, so the card cannot say it is normal for canola',
    );
    await expect(office.getByText(/0\.65/).first()).toBeVisible();
  });

  test('A legume predecessor grants no N credit or rotation bonus, and the card says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The N planner publishes the legume credit line as a number.
    await expect(office.getByText(/legume 0/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine excludes both the legume N credit and the +2% rotation bonus for canola, but the lesson is conditional on the previous crop being soybean and buried in one sentence; the credit block shows a silent legume 0 instead of "no legume credit - canola is not a legume"',
    );
    await expect(office.getByText(/no legume credit/i).first()).toBeVisible();
  });

  test('Hives show a boost and a bloom deadline.', async ({ page }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: K5 - the hive surface is a pollination chip only: no hive count, boost or bloom deadline is shown on the crop page, and pollination settles only as a price factor absent from the harvest report',
    );
    await expect(office.getByText(/boost/i).first()).toBeVisible();
    await expect(office.getByText(/bloom deadline/i)).toBeVisible();
  });

  test('Crusting and pod shatter are visible before they become a sale discount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // Crust loss is a real stand-card row.
    await expect(office.getByText('Stand & replant')).toBeVisible();
    await expect(office.getByText('Crust loss').first()).toBeVisible();
    test.fail(
      true,
      'gap: K3 - pod shatter is computed as a harvest limiter but never read, and the generic and canola-specific shatter curves compose without a pinned product; crust has no resolving action or recovery band on the row.',
    );
    await expect(office.getByText(/shatter/i).first()).toBeVisible();
    // The pod-shatter window is Jul 25-Aug 15.
    await expect(office.getByText(/Jul 25.Aug 15/).first()).toBeVisible();
  });

  test('A damp lot shows self-heating risk before the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: K2 - the bin strip shows moisture, holding and heat flags, but not the oilseed 8-10% safe band or the rapid self-heating note before the sale; storage risk thresholds ignore the catalog band',
    );
    await expect(office.getByText(/self-heating/i).first()).toBeVisible();
  });

  test('The seed field is bounded to stock, defaults to 5.5 lb/ac and labels pounds, not an implied row-crop rate.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Canola/rapeseed (spring type)');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: the seed field is a generic bounded input: no stock bound, no 5.5 lb/ac default and no pound unit on the field.',
    );
    await expect(action.getByText(/5\.5 lb\/ac/)).toBeVisible();
  });

  test('The rotation row states "no legume credit" with its reason in text, never a silent zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: the engine never mints a legume credit for canola, but the rotation timeline says the credit ledger is not published; there is no explicit "no legume credit" row with the reason canola is not a legume',
    );
    await expect(office.getByText(/no legume credit/i).first()).toBeVisible();
    await expect(office.getByText(/not a legume/i).first()).toBeVisible();
  });

  test('The crust-break receipt shows the recovered stand before the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (Functional) gives crust/replant an alert with a deadline and an enabling tool, but the crust row is read-only - the roll pass exists in the catalog but is not linked, and no receipt reports a recovered stand',
    );
    await expect(office.getByText(/recovered stand/i)).toBeVisible();
  });

  test('Shatter and self-heating estimates are labelled as estimates and replaced by settled discounts on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: K2/K3 - no shatter or self-heating estimate is surfaced, let alone labelled, and no settled discount replaces it on a ticket.',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('At 360 px the crust card and sale dialog do not overflow and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no crust card and no canola sale dialog on the Crops desk to open.',
    );
    await expect(page.getByRole('region', { name: /crust/i })).toBeVisible();
  });
});
