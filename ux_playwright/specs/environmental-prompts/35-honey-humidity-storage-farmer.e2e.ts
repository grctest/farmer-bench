import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Honey humidity and storage - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the apiary desk with hive and honey-house
 * cards, the extraction planner, the storage room card, the residue hold
 * banner, the sale ticket and the journal.
 *
 * Analysis (Partially supported): each hive's stored grade, storage loss,
 * store temperature and humidity and any treatment hold already reach the hive
 * card and detail, but they are single fact rows: there is no honey-house
 * summary, no lot cards, no storage-suitability rows, no extraction planner
 * with kg per worker-day, no persistent hold banner, no storage-effect line on
 * the sale ticket, no weather-to-store link and no season recap.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/honey-humidity-storage-farmer):
 * verdict PARTIAL; findings 1 high, 2 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/35-honey-humidity-storage-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The honey-house card shows grade, moisture, storage climate and hold status.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    // Supported today: the honey total, the withdrawal count and the hive
    // facts (stored grade, honey store) once a hive exists.
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    await expect(apiary.getByText('Withdrawals')).toBeVisible();
    await expect(
      apiary.getByText(/No hives yet\. Place a hive near bloom to start a forage record\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no honey-house summary with lots by grade, average moisture or a hold status; moisture is not a hive fact at all, and F35-03 shows moisture and purity latch on the first tick while F35-04 leaves the residue read on a dead field',
    );
    await expect(apiary.getByText(/moisture/i).first()).toBeVisible();
    await expect(apiary.getByText(/not measured/i).first()).toBeVisible();
  });

  test('Storage suitability warns about both humid downgrade and cold crystallization.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no storage room card and no suitability words; the apiary only prints a temperature and humidity pair, never the humid-downgrade or cold-crystallization risk - the engine rules are live (above 30 °C, above 65% humidity, below 10 °C for 90+ days crystallizes, results stage 3) but F35-01 lets caller climate regrade the lots',
    );
    await expect(apiary.getByText(/crystalliz/i)).toBeVisible();
    await expect(apiary.getByText(/downgrade/i)).toBeVisible();
  });

  test('A residue hold blocks sale and processing, with its source and release date visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText('Withdrawals')).toBeVisible();
    test.fail(
      true,
      'gap: the apiary reports only a withdrawal count and a days-left chip; no hold banner names the source treatment or the release date - results stage 5 confirms the sale block is real engine-side (apiarySaleBlocked) but no UI surface shows it, and F35-04 leaves the residue read on a dead field',
    );
    await expect(apiary.getByText(/release date|released on|until \d/i)).toBeVisible();
  });

  test('The sale ticket shows how grade and storage changed the price.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no honey sale ticket; nothing shows grade, moisture, deductions or a storage-effect line on price; F35-01 lets the storage tool raise the lot grade that settles, and F35-05 leaves the catalog note saying no grade degradation is modeled',
    );
    await expect(apiary.getByText(/storage[- ]effect/i)).toBeVisible();
  });

  test('Daily weather is reflected in the storage climate, or the card says why not.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByLabel('Weather strip')).toBeVisible();
    const apiary = await openApiary(page);
    test.fail(
      true,
      'gap: the Weather strip publishes humidity and temperature but nothing connects them to a honey storage climate, and no card explains why not; results stage 4 confirms relativeHumidityForDay does reach the nightly storage settlement, but the storage tool overwrites it with caller values (F35-01) and the year-long storageDays ratchet dilutes later weather (F35-03)',
    );
    await expect(apiary.getByText(/storage climate/i)).toBeVisible();
  });

  test('Lots, stores, workers, equipment and buyers are pickers; no lot id is a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no lot, store, worker, equipment or buyer picker exists; the apiary has no honey-house form at all, and F35-02 broadcasts one storage climate to every colony and lot',
    );
    await expect(apiary.getByLabel(/lot/i).first()).toBeVisible();
  });

  test('Extraction capacity in kg per worker-day is shown before extract, and the receipt shows kg, grade and capacity used.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no extraction planner; no kg-per-worker-day capacity is shown and no extraction receipt reports kg, grade or capacity used - results stage 2 confirms the engine capacity is real (HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200) but only the generic harvest form exposes it',
    );
    await expect(apiary.getByText(/kg per worker[- ]day/i)).toBeVisible();
  });

  test('Storage suitability names both the humid downgrade and the cold crystallization risk before a move.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no move-to-storage dialog; neither the humid downgrade nor the cold crystallization risk is named before a move, and F35-01 lets the storage tool declare its own climate instead of reading the persisted one',
    );
    await expect(apiary.getByText(/too warm|downgrade risk/i)).toBeVisible();
    await expect(apiary.getByText(/crystallization risk/i)).toBeVisible();
  });

  test('A residue hold is a persistent focusable banner with its source and release date, and sale is blocked while it is active.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no residue-hold banner exists as a focusable region; the withdrawal chip carries neither source nor release date - the engine hold and sale block are real (results stage 5) but F35-04 reads the residue flag from a dead apiary field',
    );
    const banner = apiary.getByRole('region', { name: /residue hold/i });
    await expect(banner).toHaveCount(1);
    await banner.focus();
    await expect(banner).toBeFocused();
  });

  test('The honey house at 360 px has no horizontal overflow; axe is serious/critical clean with the sale flow open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no honey sale flow to open, so the 360 px and axe checks can only run over the Apiary desk',
    );
    await expect(page.getByRole('dialog', { name: /sale/i })).toBeVisible();
  });
});
