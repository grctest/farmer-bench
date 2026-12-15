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
      'gap: there is no honey-house summary with lots by grade, average moisture or a hold status; moisture is not a hive fact at all, and a fresh apiary has no hive to show one',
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
      'gap: there is no storage room card and no suitability words; the apiary only prints a temperature and humidity pair, never the humid-downgrade or cold-crystallization risk',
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
      'gap: the apiary reports only a withdrawal count and a days-left chip; no hold banner names the source treatment or the release date, and there is no sale or processing block to inspect',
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
      'gap: there is no honey sale ticket; nothing shows grade, moisture, deductions or a storage-effect line on price',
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
      'gap: the Weather strip publishes humidity and temperature but nothing connects them to a honey storage climate, and no card explains why not',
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
      'gap: no lot, store, worker, equipment or buyer picker exists; the apiary has no honey-house form at all',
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
      'gap: there is no extraction planner; no kg-per-worker-day capacity is shown and no extraction receipt reports kg, grade or capacity used',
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
      'gap: there is no move-to-storage dialog; neither the humid downgrade nor the cold crystallization risk is named before a move',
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
      'gap: no residue-hold banner exists as a focusable region; the withdrawal chip carries neither source nor release date and no sale is blocked',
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
