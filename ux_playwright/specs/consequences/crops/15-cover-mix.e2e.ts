import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: cover mix - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk cover card (species, biomass,
 * GDD, termination deadline), the interseeding action, the termination card,
 * the grazing action, and the follower-field preview.
 *
 * Analysis (Partially supported): a single cover-mix credit row (biomass,
 * projected service credit, spring termination window) and the standing-cover
 * alert exist, and termination already posts the nitrogen and service credits,
 * but the seed mix, GDD progress, seed-set risk, seedbank trend, follower
 * preview and the no-sale explanation that carry the stewardship story are
 * absent from every mode, and the interseed and graze paths live only in the raw
 * tool index.
 *
 * Results (prompt_results/consequences/crops/15-cover-mix): overall Partially
 * functional; gates 2, 4 and 8 met (5 mostly; 1, 3, 6, 7 and 10 partially; 9
 * met on the whole-field path only); findings 3 high, 3 medium, 2 low -
 * intercrop termination banks a flat N credit regardless of biomass (CM-01),
 * graze-then-terminate double-banks feed, manure and N (CM-02) and the
 * intercrop path has no service credit (CM-03).
 */
const prompt = loadPrompt('consequences/crops/15-cover-mix.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('No screen offers a sale price or Sell action for cover mix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('COVER-MIX CREDIT')).toBeVisible();
    // The negative promise does hold: no Sell action and no price.
    await expect(
      office.getByRole('button', { name: /Sell.*cover/i }),
    ).toHaveCount(0);
    await expect(office.getByText(/cover mix price/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the no-sale guard is engine truth and Gate 8 is met, but the rule is implicit in the UI - with no base price and no sell action the player cannot tell a bug from a missing unlock from the design, and no panel explains where the value lands.',
    );
    await expect(office.getByText(/This crop is not sold/i)).toBeVisible();
  });

  test('The termination deadline and seed-set risk are visible before the window closes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('COVER-MIX CREDIT')).toBeVisible();
    test.fail(
      true,
      'gap: CM-06 - the cover row shows biomass and a fixed spring window only: no GDD, seeded day, frost or seed-set flag, and the catalog seeding window is unread.',
    );
    await expect(office.getByText(/seed-set/i).first()).toBeVisible();
    await expect(office.getByText(/deadline/i).first()).toBeVisible();
  });

  test('The follower preview shows the N, quality and weed effects at stake.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 4 is met for the documented follower effects in the engine, but no follower-effect projection exists on the desk; the rotation hint only says "legume N credit possible".',
    );
    await expect(office.getByText(/follower/i).first()).toBeVisible();
    // The seed mix is 70/16/7 lb/ac rye/clover/radish and the N credit 38 lb/ac.
    await expect(office.getByText(/70\/16\/7|70 lb/).first()).toBeVisible();
    await expect(office.getByText(/38 lb\/ac/)).toBeVisible();
    await expect(office.getByText(/weed pressure/i).first()).toBeVisible();
  });

  test('The service credit posts once per field-year and never as buyer cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('COVER-MIX CREDIT')).toBeVisible();
    test.fail(
      true,
      'gap: CM-03 and Gate 5 (mostly met; the service watermark has no rollover reader) - the posted watermark is never projected, so earned, posted and lost credits look identical, the bare dollar figure reads like settled cash, and the intercrop path has no service credit at all.',
    );
    await expect(office.getByText(/watermark/i)).toBeVisible();
    await expect(office.getByText(/once per field-year/i)).toBeVisible();
  });

  test('An unterminated stand and the seedbank survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: CM-05 and Gate 5 - the seedbank trend has no panel, and no year-boundary carry line makes an unterminated stand or the seedbank findable again; there is no seed-set weed escape, the seedbank rises generically while any stand stands.',
    );
    await expect(office.getByText(/year boundary/i)).toBeVisible();
    await expect(office.getByText(/seedbank/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; `plant_intercrop` and `terminate_intercrop` live only in a title.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: CM-06 - the desk still prints raw tool names (get_nutrient_status, get_nitrogen_balance) and machine ids; the intercrop verbs are reachable only through the raw tool index, not a player surface, and the enabling tool is mislabelled.',
    );
    await noEngineIds(page);
  });

  test('The termination day is bounded to the window, unit-labelled, and defaulted to today; biomass, GDD and credit show units and a basis.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('COVER-MIX CREDIT')).toBeVisible();
    test.fail(
      true,
      'gap: CM-04 - there is no termination day control on the desk, and the biomass and credit lines carry no GDD or basis label; the intercrop path has no planting-window, soil-temperature or seedbed gate.',
    );
    const day = office.getByRole('spinbutton', { name: /terminate day/i });
    await expect(day).toBeVisible();
    await expect(office.getByText(/basis/i).first()).toBeVisible();
  });

  test('The projected credit is labelled as an estimate until it posts, and the receipt stage shows the posted value and the seedbank delta.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('COVER-MIX CREDIT')).toBeVisible();
    test.fail(
      true,
      'gap: CM-01 - the credit renders as a bare dollar figure with no projected label, no termination receipt shows the posted value or the seedbank delta, and intercrop termination banks a flat N credit regardless of biomass.',
    );
    await expect(office.getByText(/posts at termination/i)).toBeVisible();
    await expect(office.getByText(/seedbank delta/i)).toBeVisible();
  });

  test('The Graze control, when disabled, shows its reason in text; a test names that the reason is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('COVER-MIX CREDIT')).toBeVisible();
    test.fail(
      true,
      'gap: CM-02 - grazing lives only in the Manual tool dialog: no Guided Graze control exists, so no disabled reason is rendered beside the biomass gate, and graze-then-terminate double-banks feed, manure and the full N credit with no watermark.',
    );
    const graze = office.getByRole('button', { name: /Graze/ });
    await expect(graze).toBeVisible();
    await expect(graze).toBeDisabled();
    await expect(
      office.getByText(/needs a herd|below the graze floor/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the cover card and follower preview have no horizontal overflow, and axe reports no serious or critical violations with the termination dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither a cover card nor a follower preview exists, and there is no terminate dialog to open on the desk.',
    );
    await expect(page.getByRole('region', { name: /cover/i })).toBeVisible();
    await expect(page.getByRole('region', { name: /follower/i })).toBeVisible();
  });
});
