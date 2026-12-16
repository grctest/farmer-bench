import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Fish pond aquaculture - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Aquaculture card on the map with pond
 * count and total fish; a Pond detail screen; a season band widget;
 * harvest-ready suggestions.
 *
 * Analysis (Partially supported): the Animals desk has a Fish ponds card with
 * grow-out progress, survival, oxygen, disease, structure, season rows and
 * prefilled harvest/stock/manage buttons, and a harvest-ready suggestion and
 * objective exist; but a new player cannot build or sell a pond from the
 * guided UI, the season window has no band, delivered water and work-order
 * status are absent, and the harvest is not a graded receipt.
 *
 * Results (prompt_results/entity-readiness/animals/fish-pond): partially
 * functional; findings 1 high, 3 medium, 8 low - grade-C lots are unsellable
 * and undisposable so the 0.85 multiplier is dead (FP-06), pond chores do not
 * bind labour (FP-02), stocking capital is never relieved (FP-05) and the
 * season gates only stock/harvest while Night growth runs year-round (FP-07).
 */
const prompt = loadPrompt('plan-prompt/animals-10-fish-pond.md');

/** The farm office with the Animals desk open. */
async function animals(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board')).toBeVisible();
  return office;
}

/**
 * Open one fish tool from the Manual tool index. The guided catalog has no
 * pond verbs, so this is the only path a pond owner has today.
 */
async function fishTool(page: Page, toolName: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index.getByRole('textbox', { name: 'Search tools' }).fill('fish');
  const entry = index.locator('ul button').filter({ hasText: toolName }).first();
  await expect(entry).toBeVisible();
  await entry.click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build, stock, feed, harvest and sell without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animals(page);
    // The Animals desk is the home of the pond card, and the Manual index is
    // the only place the fish tools are reachable.
    await expect(office.getByRole('button', { name: 'Guided care' })).toBeVisible();
    await office.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index.getByRole('textbox', { name: 'Search tools' }).fill('fish');
    await expect(index.locator('ul button').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Aquaculture card or pond flow exists in the Guided catalog - a student must find the fish tools by tool name in the Manual index, and sell_fish is the sole outlet',
    );
    await expect(
      page.getByRole('region', { name: 'Aquaculture' }),
    ).toBeVisible();
  });

  test('Building, stocking, harvesting and selling show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    // The manual harvest form has the shared review step...
    const action = await fishTool(page, 'harvest_fish_pond');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pond build, stock, harvest or sell dialog is offered from the guided UI with the pond capital, fingerling cost, expected lb and grade band previewed',
    );
    await expect(action.getByText(/pond capital/i)).toBeVisible();
    await expect(action.getByText(/expected lb/i)).toBeVisible();
  });

  test('Harvests and sales appear in the journal/inbox and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: with no pond there is no fish harvest or sale line in the journal and no fish lot card to inspect there',
    );
    await expect(turns.getByText(/fish/i)).toBeVisible();
  });

  test('The season window gates stocking, harvest and sale with a plain reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: no season band or season chip exists, and no pond action is disabled with a plain out-of-season reason in its accessible name - the card only prints "In season: yes/no" rows, and reasons are hover-only titles; FP-07 (Medium): only stock and harvest call `pondActionInSeason` (AQUACULTURE_SEASON_CHAIN days 60-330), while Night growth/mortality/water/disease and care/aerate/treat/sale run year-round',
    );
    await expect(page.getByRole('region', { name: 'Season band' })).toBeVisible();
  });

  test('The water requirement is visible daily and a shortfall affects the pond.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: delivered water is not published on the pond card (it says so), there is no gauge against the daily requirement (2,000 L/acre/day) and no drought note, even though the engine computes farm-wide supply and drought severity (a drought can curtail supply by up to 75% and a shortage over 5% already emits POND_WATER_SHORTAGE); FP-09 also leaves `pondWaterDeliveredL` absent and `pondDroughtSeverity` private',
    );
    await expect(page.getByRole('region', { name: 'Water gauge' })).toBeVisible();
    await expect(page.getByText(/drought/i).first()).toBeVisible();
  });

  test('Harvest requires an active work order and the UI explains how to book one.', async ({
    page,
  }) => {
    await startFarm(page);
    // The manual harvest form does ask for the work order...
    const action = await fishTool(page, 'harvest_fish_pond');
    await expect(action.getByText(/work.?order/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the pond card shows no work-order status and no "Book harvest" verb - the harvest tool takes a workOrderId and the engine can return QUEUED, but the UI explains neither; FP-11 also lets `createFishHarvestWorkOrder` book an order for an unstocked, immature or out-of-season pond that harvest later refuses',
    );
    await expect(
      page.getByRole('button', { name: /Book harvest/i }),
    ).toBeVisible();
  });

  test('Grade and multiplier are shown from pond health at harvest, not chosen by the player.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: no pond exists to grade, and the card prints only a persisted past grade labelled "(persisted)" - gradeBasis is published but not shown and no forecast from health is offered; the engine grades A at health >= 85, B at >= 70, else C with multipliers 1.1/1.0/0.85, and harvest weight is `round(surviving * 1.5 * min(1, growthDays/120))` lb',
    );
    await expect(page.getByText(/grade forecast/i)).toBeVisible();
    await expect(page.getByText(/multiplier/i).first()).toBeVisible();
  });

  test('Low-grade or unsellable fish have an explained path and no cash mint.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: FP-06 (High) - a grade-C fish lot is refused with UNSOUND_LOT by `fishLotConsumptionBlock` and has no diversion, compost, render or discard path, so the published 0.85 multiplier is unreachable; no fish lot or grade multiplier is shown anywhere, so the low-grade path is not explained and unsellable fish have no stated no-cash outcome',
    );
    await expect(page.getByText(/0\.85/)).toBeVisible();
    await expect(page.getByText(/no cash/i)).toBeVisible();
  });

  test('Early and late harvest consequences are explained before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await fishTool(page, 'harvest_fish_pond');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest form states no early-versus-late trade-off (light fish versus mortality and feed cost); the card only shows a late-harvest estimate after the fact',
    );
    await expect(action.getByText(/too early/i)).toBeVisible();
    await expect(action.getByText(/too late/i)).toBeVisible();
  });

  test('Mortality is visible before harvest.', async ({ page }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: there is no pond on the opening farm, so the survival, oxygen and disease snapshot - itself a snapshot with no trend or loss delta - cannot be read',
    );
    await expect(page.getByText(/survival/i).first()).toBeVisible();
    await expect(page.getByText(/fish died/i)).toBeVisible();
  });

  test('A second pond cycle is possible.', async ({ page }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: no pond exists and no build verb is in the guided catalog, so a second stocking cycle cannot be started from the UI - the engine itself keeps the pond structure after harvest and allows restocking',
    );
    await expect(page.getByRole('button', { name: /Build a pond/i })).toBeVisible();
  });

  test('Every number (acres, fingerlings, lb, days) is bounded, unit-labelled and defaulted; harvest weight and grade are labelled estimates until the harvest posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: no pond form exists with bounded acres, fingerlings against the 500/acre cap, lb or day fields, and no harvest weight or grade is labelled an estimate until the harvest posts; the engine caps are 20 ponds (`POND_LIMIT_REACHED`), 500 fingerlings/acre (`FINGERLING_CAP_EXCEEDED`) and 120 grow-out days',
    );
    await expect(page.getByText(/500 per acre/i)).toBeVisible();
    await expect(page.getByText(/estimate until/i)).toBeVisible();
  });

  test('Stock, harvest and sale dialogs show current state (water, season, work order) next to the choice and cash before -> after before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await fishTool(page, 'stock_fish_pond');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic stock form shows neither water, season nor work-order state beside the choice, nor a cash before -> after line',
    );
    await expect(action.getByText(/cash before/i)).toBeVisible();
    await expect(action.getByText(/season/i).first()).toBeVisible();
  });

  test('Harvest and sale end on an in-dialog receipt and also post to the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: no fish harvest or sale flow exists with a lot receipt (lb, grade, multiplier) and a settlement receipt (price, multiplier, net), each with a next action',
    );
    await expect(page.getByRole('region', { name: 'Harvest receipt' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Settlement receipt' })).toBeVisible();
  });

  test('The fish price on the lot card is the same authoritative number the settlement uses; a stale price is never shown silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await animals(page);
    test.fail(
      true,
      'gap: there is no fish lot card and no per-unit fish price surface - sell_fish settles at the engine register and the UI only shows a generic receipt',
    );
    await expect(page.getByText(/unit price/i).first()).toBeVisible();
    await expect(page.getByText(/stale price/i)).toBeVisible();
  });

  test('A test would fail if harvest became possible without an active work order or if the season window stopped gating the actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await fishTool(page, 'harvest_fish_pond');
    await expect(action.getByText(/work.?order/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no pond action surface in the guided UI with an enforced work order or a season gate, so neither invariant can be exercised',
    );
    await expect(page.getByRole('region', { name: 'Season band' })).toBeVisible();
  });
});
