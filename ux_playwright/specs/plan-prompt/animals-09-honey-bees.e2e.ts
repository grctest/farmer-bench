import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Honey-bee apiary - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Apiary card on the map with colony count
 * and hive health; an Apiary detail screen; bloom and weather strip;
 * pollination-contract cards; a winter-prep countdown.
 *
 * Analysis (Partially supported): the Apiary desk is a real five-tab
 * workspace with per-hive need chips, bloom windows, forage gauges, pollination
 * overlap and siting facts, and the map and shop already treat bees as an
 * apiary rather than livestock; but the varroa clock, the winter 15 kg line,
 * treatment withdrawal, harvest grading, move stress and contract detail are
 * missing or only published as raw engine fields.
 *
 * Results (prompt_results/entity-readiness/animals/honey-bees): partially
 * functional; findings 1 high, 5 medium, 10 low - the wildflower bloom calendar
 * is compared on a January-based month scale (HB-01), contract settlement,
 * deposit posting and fallback offers are inconsistent (HB-02 to HB-04),
 * split recovery has no writer (HB-05) and bee chores never spend labour
 * (HB-06).
 */
const prompt = loadPrompt('plan-prompt/animals-09-honey-bees.md');

/** Open the Apiary desk, the real surface behind every apiary prompt. */
async function apiary(page: Page): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Apiary desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can establish, treat, harvest and contract without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    // The workspace exists with its five sections and the hives empty state.
    await expect(
      office.getByRole('tablist', { name: 'Apiary sections' }),
    ).toBeVisible();
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    await expect(
      office.getByText(/No hives yet\. Place a hive near bloom/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no establish, treat, harvest or contract flow - its sections stop at Hives, Bloom, Forage, Pollination and Siting, and the only actions are generic apiary tool buttons',
    );
    await expect(office.getByRole('tab', { name: 'Harvest' })).toBeVisible();
    await expect(
      office.getByRole('tab', { name: 'Health' }),
    ).toBeVisible();
  });

  test('Establishing a hive and harvesting honey show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await expect(office.getByText(/No hives yet/)).toBeVisible();
    test.fail(
      true,
      'gap: with no hive on the opening farm there is no establish dialog with cash before -> after and no harvest dialog with a preview and confirmation',
    );
    await expect(
      office.getByRole('region', { name: 'Harvest lot card' }),
    ).toBeVisible();
  });

  test('Harvests and pollination fees appear in the journal/inbox and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no honey harvest or pollination fee line is posted to the journal, and no lot card is kept there for inspection',
    );
    await expect(turns.getByText(/honey|pollination fee/i)).toBeVisible();
  });

  test('Buying bees through the livestock shop is impossible and shows the apiary redirect.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: /^animals$/i }).click();
    // The bees row offers the apiary redirect instead of a purchase button.
    await expect(
      shop.getByRole('button', { name: 'Manage bees in the Apiary desk' }),
    ).toBeVisible();
    await expect(
      shop.getByRole('button', { name: /^Buy Bees/ }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: HB-08 (Low) - the `buy_livestock` species union filters `bees` out, so the specific USE_APIARY_TOOL redirect is unreachable and a caller gets generic argument validation instead',
    );
    // Engine authority: the livestock path must redirect, never create a hive.
    const { sessionId } = await createSession(page.request);
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'bees', head: 1 } },
      ]);
      expect(result.ok, 'the livestock path cannot buy bees').toBe(false);
      expect(result.code, 'the refusal points at the apiary').toBe(
        'USE_APIARY_TOOL',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The mite treatment due date and withdrawal window are visible and enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    // The header publishes a withdrawal tally...
    await expect(office.getByText('Withdrawals', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows a withdrawal tally but no mite-treatment due date, no treatment calendar and no withdrawal end day blocking honey sale - `VARROA_BROOD_PEAK_DAY = 190` exists but `predictedThresholdDay` is hard-coded null; 42 is the treatment course length and 42 + 14 = 56 is the calibrated withdrawal, which the engine enforces through `apiarySaleBlocked`/`honeyTradeBlocked` while the UI shows only one chip',
    );
    await expect(office.getByText(/mite treatment due/i)).toBeVisible();
    await expect(office.getByText(/honey sale blocked/i)).toBeVisible();
  });

  test('Winter stores versus the 15 kg target are always visible in the autumn.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    // The header counts winter-high-risk hives...
    await expect(
      office.getByText('Winter high risk', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the header counts winter-high-risk hives but never shows stores against the 15 kg winter line (`DEFAULT_WINTER_FEED_TARGET_KG = 15` is engine-only and the desk shows only `winterFeedDeficitKg` and the risk chip), and there is no winter-prep checklist',
    );
    await expect(office.getByText(/15 kg/)).toBeVisible();
  });

  test('A queenless colony shows the population decline and the requeen action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await expect(
      office.getByRole('region', { name: 'Apiary desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no queenless count, population-decline line or requeen action is rendered - a hive card shows queen text only, and there is no hive on the opening farm',
    );
    await expect(office.getByText(/queenless/i)).toBeVisible();
  });

  test('Hive moves show the daylight versus planned-night stress before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await office.getByRole('tab', { name: 'Siting' }).click();
    // The siting tab exists and is honest about having nothing to site.
    await expect(office.getByText(/No hives to site yet/)).toBeVisible();
    test.fail(
      true,
      'gap: no move dialog exists and the siting tab never shows the daylight versus night-move stress difference - nightMove and the health loss hide under "More arguments" in the generic form',
    );
    await expect(office.getByText(/night move/i)).toBeVisible();
    await expect(office.getByText(/health/i).first()).toBeVisible();
  });

  test('Honey grade and multiplier are shown at sale, with the moisture/purity reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    // The header publishes the honey total in kg.
    await expect(office.getByText(/Honey: \d/)).toBeVisible();
    test.fail(
      true,
      'gap: the header shows a honey total in kg but no lot grade, multiplier or moisture/purity reason at sale - the graded lot is only a generic receipt',
    );
    await expect(office.getByText(/grade .*multiplier/i)).toBeVisible();
    await expect(office.getByText(/moisture/i)).toBeVisible();
  });

  test('Pollination contracts show the crop yield effect and the breach risk of spraying.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await office.getByRole('tab', { name: 'Pollination' }).click();
    // Overlap rows and a contracts card exist...
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    await expect(office.getByText('Contracts', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: contracts are a bare id/label list with no hives assigned, expected fee, crop yield effect or spray-breach warning - the engine settles `fee * fulfilled * (1-dock) * forage * coverage * risk` and docks 25% for uncoordinated bloom spray, and HB-02 to HB-04 under-pay delivered service, gate a receipt on cash, and make calendar-fallback offers undeliverable',
    );
    await expect(office.getByText(/yield effect/i)).toBeVisible();
    await expect(office.getByText(/breach/i)).toBeVisible();
  });

  test('Mowing a flower strip inside the regrowth window is warned about before it happens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await office.getByRole('tab', { name: 'Bloom' }).click();
    // The bloom tab explains windows and field nectar after the fact.
    await expect(office.getByText('Bloom calendar')).toBeVisible();
    await expect(office.getByText('Field nectar')).toBeVisible();
    test.fail(
      true,
      'gap: the bloom tab lists windows and field nectar but never warns about mowing a flower strip inside its regrowth window - the blackout is only shown after the cut, and the mow action carries no apiary caution',
    );
    await expect(office.getByText(/regrowth/i)).toBeVisible();
  });

  test('Every number (hive count, kg, %, days) is bounded, unit-labelled and defaulted; honey grade and multiplier are an estimate until the lot is graded.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    // The honey total and the stat labels carry their units...
    await expect(office.getByText(/Honey: \d+(\.\d+)? kg/)).toBeVisible();
    await expect(office.getByText('Honey (kg)')).toBeVisible();
    test.fail(
      true,
      'gap: the hive count is unbounded in the UI (the catalog cap is 30, the 31st colony returns `CAPACITY_EXCEEDED`, and the header only says "Hives: N") and there is no grade band or multiplier estimate for a honey lot (grades A/B/C/processing at 1.0/0.9/0.72/0.4 exist only in the receipt)',
    );
    await expect(office.getByText(/of 30/)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The establish, treat and harvest dialogs show current state (colonies, mite load, stores) and the deal (cash before -> after, withdrawal) before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await expect(
      office.getByRole('region', { name: 'Apiary desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no establish, treat or harvest dialog exists, so neither the current state (colonies, mite load, stores) nor a cash before -> after deal is shown',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/mite load/i)).toBeVisible();
  });

  test('Harvest and pollination fee results end on an in-dialog receipt and post to the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    await expect(
      office.getByRole('region', { name: 'Apiary desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harvest or pollination fee flow exists, so there is no receipt with "Harvest another" or "Sell lot" and nothing posts to the journal',
    );
    await expect(
      office.getByRole('button', { name: /Harvest another/ }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /Sell lot/ })).toBeVisible();
  });

  test('The shop redirect for bees is a plain sentence with a link to the apiary, and no raw tool name appears.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: /^animals$/i }).click();
    await expect(
      shop.getByRole('button', { name: 'Manage bees in the Apiary desk' }),
    ).toBeVisible();
    // The redirect names the apiary desk in plain words, with no tool id.
    await expect(shop.getByText(/Apiary desk/).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('A test would fail if the mite treatment due date or the honey-sale withdrawal block disappeared.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiary(page);
    // The withdrawal tally is the only withdrawal surface today...
    await expect(office.getByText('Withdrawals', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: neither the mite treatment due date nor a honey-sale withdrawal block is rendered, so neither could disappear - the tally is a bare count, while the engine blocks every honey outlet for the 56-day withdrawal via `honeyTradeBlocked`',
    );
    await expect(office.getByText(/mite treatment due/i)).toBeVisible();
    await expect(office.getByText(/honey cannot be sold/i)).toBeVisible();
  });
});
