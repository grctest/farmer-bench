import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Apiary-to-orchard pollination-grade farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Orchard card and an Apiary card on the
 * farmstead map, plus a Pollination seam board; a block card with variety,
 * age, bearing status and bloom; a hive list with reserved and free colonies;
 * suggestion cards ("Orchard A blooms in 6 days - 4 hives needed"); journal
 * lines and inbox results.
 *
 * Analysis (Partially supported): the Apiary desk has a Pollination tab with
 * per-colony bloom overlap and settlement risk, the field risk strip already
 * shows the pollination factor, shortfall and bloom-spray hive hazard, and the
 * Perennials desk states bearing status honestly, but there is no seam board,
 * no reserved-versus-free colony split, no contract offer with fee or booking
 * fee, no grade-input panel and no apiary-fee settlement ticket.
 *
 * Results (prompt_results/agent-readiness-v6/apiary-orchard-pollination-grade-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 2 medium, 0 low
 * (F106-01, F106-02); contract offer/deposit, placement attribution, bloom
 * overlap, the pollination factor at flowering and harvest and the once-keyed
 * apiary fee are implemented, while the bloom-spray breach does not dock fruit
 * grade and a fresh perennial block cannot bear within the one-year horizon.
 */
const prompt = loadPrompt('scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md');

/** The farm office dialog opened on a desk tab. */
async function officeOn(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open one tab of the Apiary desk and return the desk section. */
async function apiaryTab(page: Page, tab: string): Promise<Locator> {
  const office = await officeOn(page, 'Apiary');
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office.getByRole('region', { name: 'Apiary desk' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A block shows its bearing year and whether it can fruit this season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Perennials');
    await expect(office.getByText('Block hub', { exact: true })).toBeVisible();
    // With no block, the desk says so and how to start one - never a fake one.
    await expect(
      office.getByText(/No perennial block reported/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no block exists on the opening farm, and the plan queue lists no care actions for the non-bearing years - the bearing line exists only once a block was established (perennial-desk.tsx:532-646); F106-01: a freshly established apple block (bearingAgeYears 4) cannot bear inside the 365-day horizon even though the status card discloses bearsWithinHorizon',
    );
    await expect(office.getByText(/Bearing in year|Not bearing yet/)).toBeVisible();
  });

  test('The seam board shows hives required, hives credited and living colonies.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryTab(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    // Honest today: it says no overlap is published instead of inventing one.
    await expect(
      apiary.getByText(/No pollination overlap is published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no seam board joining a block to its hives - the Pollination tab lists per-colony overlap only, with no hives required, hives credited or living-colony count per block',
    );
    await expect(apiary.getByText(/hives required/i)).toBeVisible();
    await expect(apiary.getByText(/hives credited/i)).toBeVisible();
  });

  test('A bloom spray shows its apiary consequences before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryTab(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: the spray hazard is one sentence elsewhere (the pest desk and triage wizard) - the spray dialog shows no standing, fee docket or colony-health effects before Confirm spray; F106-02: harvest only multiplies yield by 0.88 and stamps beeHazardLoss - no grade cap reaches the fruit lot',
    );
    await expect(apiary.getByText(/standing/i)).toBeVisible();
    await expect(apiary.getByText(/colony health/i)).toBeVisible();
  });

  test('The grade panel names each input and whether it is estimated or settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Perennials');
    await expect(office.getByText('Fruit lots', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the fruit lot badge is the only grade surface - there is no grade panel breaking the grade into pollination, weather, spray and variety inputs marked estimate or settled; F106-02 leaves the spray input with no grade effect to show',
    );
    await expect(office.getByText(/Grade inputs|Grade panel/i)).toBeVisible();
    await expect(office.getByText(/pollination/i).first()).toBeVisible();
  });

  test('The settlement ticket pays the apiary fee once and shows both enterprises in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Money');
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: there is no apiary settlement ticket (fruit lot lines plus one fee line), and no per-enterprise NAV attribution for the orchard and the apiary (stage 5: the booking deposit is once-keyed and graded-lot NAV has one authority at computeNav)',
    );
    await expect(office.getByText(/apiary fee/i)).toBeVisible();
    await expect(office.getByText(/orchard/i).first()).toBeVisible();
  });

  test('A caller cannot inflate the hive count beyond the real colonies.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryTab(page, 'Hives');
    await expect(
      apiary.getByText(/No hives yet. Place a hive near bloom/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no hive-count control at all, reserved colonies are not projected, and nothing on the desk bounds a requested count to living colonies',
    );
    const hiveCount = apiary.getByRole('spinbutton', { name: /hives/i });
    await expect(hiveCount).toBeVisible();
    await expect(hiveCount).toHaveAttribute('max', /\d+/);
  });

  test('No tool name, JSON or colony id on the seam board or spray dialog; hives read "Hive 7 - strong - Orchard A".', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryTab(page, 'Pollination');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no seam board or spray dialog, and the hive rows print raw colony ids in monospace rather than "Hive 7 - strong - Orchard A"',
    );
    await expect(page.getByText(/Hive 7 - strong - Orchard A/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: hives within living colonies, hives/acre, spray rate, $/hive and acres.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Apiary');
    // Counts and produce already carry their unit words.
    await expect(office.getByText(/Hives: \d+/)).toBeVisible();
    await expect(office.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: no hive picker, hives/acre, spray rate bound or $/hive figure exists anywhere on the pollination surface',
    );
    await expect(office.getByText(/hives\/acre/i)).toBeVisible();
    await expect(office.getByText(/\/hive/).first()).toBeVisible();
  });

  test('The deal is visible before commitment: spray effects on standing, fee and colony health, plus the settlement preview for both enterprises.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryTab(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    await expect(
      apiary.getByText(/No pollination contract records/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no offer or spray preview exists - the contract list prints only id and label, and neither standing, fee nor colony health is previewed for the two enterprises',
    );
    await expect(apiary.getByText(/expected grade/i)).toBeVisible();
    await expect(apiary.getByText(/fee/i).first()).toBeVisible();
  });

  test('The settlement ticket pays the apiary fee once, and the grade panel marks each input estimate or settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryTab(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement ticket marks the one posted apiary fee, and no grade panel exists to mark an input estimate or settled',
    );
    await expect(apiary.getByText(/posted once|once-only/i)).toBeVisible();
    await expect(apiary.getByText(/estimated?|settled/).first()).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the fee-once and hive-credit behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryTab(page, 'Pollination');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the apiary desk has serious axe issues (its tablist has no arrow/Home/End handling and chips are tone-only), and neither fee-once nor hive-credit behaviour exists to name',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/fee once|hive credit/i).first()).toBeVisible();
  });
});
