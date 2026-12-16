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
 * Consequence audit: winter wheat - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk winter wheat page with a
 * two-year ribbon (autumn, dormancy, spring, harvest), the vernalization meter
 * (hours of 600), the Feekes spray card, the Day-365 boundary card, the straw
 * settlement panel and the grain bin page.
 *
 * Analysis (Partially supported): the field card shows stage, GDD progress,
 * soil water, temperature and stand readings, the harvest card labels its
 * moisture estimate, and the year index is visible in the shell and in the
 * rotation table, but the 600-hour vernalization meter, the two-year ribbon,
 * the Feekes window, the Day-365 boundary diff and the straw settlement have no
 * surface, and the vernalization fraction the engine publishes on every field
 * is read by nothing.
 *
 * Results (prompt_results/consequences/crops/04-winter-wheat): overall
 * Partially functional; gates 2-3 and 8-10 pass (5-7 with caveats; 1 and 4
 * partial); findings 2 high, 2 medium, 1 low - the whole-field wheat harvest
 * never persists DON risk (WW-H1) and a 365-day run accepts planting that can
 * never be harvested (WW-H2).
 */
const prompt = loadPrompt('consequences/crops/04-winter-wheat.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the harvest action from the dock and return its dialog. */
async function harvestDialog(page: Page): Promise<Locator> {
  await page.locator('button[data-game-action="harvest"]').first().click();
  const action = page.getByRole('dialog').last();
  await expect(
    action.getByRole('heading', { name: 'Harvest a field' }),
  ).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The vernalization meter shows hours against the 600-hour requirement and the gated stage.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    await expect(office.getByText('F-001', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (pass with one gap) - no vernalization meter exists: vernalizationFraction and photoperiodFactor are projected for every stand but no desk reads them, and the 600-hour requirement is never shown',
    );
    await expect(office.getByText(/chill hours|vernalization/i).first()).toBeVisible();
    await expect(office.getByText(/600/).first()).toBeVisible();
    await expect(office.getByText(/flowering gated/i)).toBeVisible();
  });

  test('Every ticket carries the year it settles in.', async ({ page }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The rotation table is the one place a crop's year is attached to a row.
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Year' })).toBeVisible();
    test.fail(
      true,
      'gap: WW-H2 - the year index is only a Y1 shell label and a rotation-table column; no harvest, grain or straw ticket carries the year it settles in, and a 365-day run accepts winter wheat that can never be harvested',
    );
    await expect(office.getByText(/settles in Y\d/)).toBeVisible();
  });

  test('The Day-365 boundary shows a diff and no silent reset.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 5 (pass for the stand, chill and lots; partial for carryover evidence) - there is no boundary card or diff: the season recap exists but it is not a Day-365 snapshot compared with the state after',
    );
    await expect(office.getByRole('region', { name: /boundary/i })).toBeVisible();
    await expect(office.getByText(/diff/i).first()).toBeVisible();
  });

  test('A failed stand cannot mint grain or straw.', async ({ page }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The stand card is real and offers the replant recommendation.
    await expect(office.getByText('Stand & replant')).toBeVisible();
    await expect(office.getByRole('button', { name: /Replant this field/ })).toBeVisible();
    test.fail(
      true,
      'gap: the engine correctly mints no grain or straw from a failed stand (README), but the desk has no explicit "no grain, no straw" outcome; stand loss and the harvest/sale consequences are not linked',
    );
    await expect(office.getByText(/no grain|failed stand/i).first()).toBeVisible();
  });

  test('Grain and straw settle once each, at their own truth.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 8 (pass for grain and straw truth; one DON-channel gap) - straw is invisible: strawFate is published but unread, and no panel ties a straw lot to its harvest or its own settlement line',
    );
    await expect(office.getByText(/grain ticket/i)).toBeVisible();
    await expect(office.getByText(/straw ticket/i)).toBeVisible();
  });

  test('Top-dress N is bounded to 0-90 lb/ac with a unit chip and a default, and Review is reachable without typing.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.locator('button[data-game-action="fertilize"]').first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('heading', { name: 'Fertilize a field' })).toBeVisible();
    // The rate is unit-labelled already.
    await expect(action.getByText(/lb\/ac/).first()).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: Gate 7 (pass with a caveat) - the rate is a generic "0 or more" field with no 0-90 bound, no shortfall default and no protein/cost preview; Review stays disabled until a product is typed in',
    );
    const rate = action.getByLabel(/Rate lb ac/i);
    await expect(rate).toHaveAttribute('max', '90');
    await expect(action.getByRole('button', { name: 'Review' })).toBeEnabled();
  });

  test('The boundary diff closes on Escape and returns focus to the boundary card.', async ({
    page,
  }) => {
    await startFarm(page);
    const opener = page.locator('button[data-game-action="harvest"]').first();
    await opener.focus();
    await opener.press('Enter');
    const action = page.getByRole('dialog').last();
    await expect(action).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
    await expect(opener).toBeFocused();
    test.fail(
      true,
      'gap: the action dialog does return focus on Escape, but there is no boundary card or boundary diff to open and close',
    );
    await expect(
      page.getByRole('button', { name: /Year boundary/ }),
    ).toBeVisible();
  });

  test('An untested DON value renders "not tested", never 0, at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: WW-H1 - no DON row exists on the bin, field or sale gate, so an untested value has no "not tested" state to render, and the whole-field harvest path never stamps donRiskPct',
    );
    await expect(office.getByText(/not tested/i).first()).toBeVisible();
    await expect(office.getByText(/DON/).first()).toBeVisible();
  });

  test('Grain and straw each end in their own in-dialog receipt carrying the year index.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await harvestDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: Gate 9 (pass, source-derived) settles grain and straw once, but the harvest dialog is a generic tool form - no grain or straw receipt, and no year index on either.',
    );
    await expect(action.getByText(/straw/i)).toBeVisible();
    await expect(action.getByText(/year/i).first()).toBeVisible();
  });

  test('The ribbon and boundary card have no horizontal overflow at 360 px and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither the two-year ribbon nor the boundary card exists, so their 360 px reflow and axe state cannot be checked',
    );
    await expect(
      page.getByRole('region', { name: /two-year|boundary/i }),
    ).toBeVisible();
  });
});
