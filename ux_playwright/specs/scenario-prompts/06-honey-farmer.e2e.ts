import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Honey farmer (apiary only) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Apiary card on the farmstead map; an
 * Apiary screen with Hives, Colonies, Bloom, Contracts, Honey, Sell and History
 * tabs; a hive card with strength and mite chips; suggestion cards, journal
 * lines, inbox results and the daily chore list.
 *
 * Analysis (Partially supported): the Apiary desk is a genuine five-tab apiary
 * surface with a hive card, need chips, bloom windows, forage gauges,
 * pollination overlap and a map tile, but the mite count is a bare engine
 * number with no inspection recency, the Honey and Contracts tabs the prompt
 * asks for do not exist, extraction and harvest are indistinguishable in the
 * UI, and no apiary term is in the glossary.
 *
 * Results (prompt_results/agent-readiness-v6/honey-farmer): partially
 * functional; findings 0 critical, 2 high, 0 medium, 3 low - the apiary loop is
 * real, but HNY-01 has no apiary enterprise margin view, HNY-06 lets storage
 * revalue honey lots from caller inputs and HNY-08/09 leave two handlers
 * unreachable; HNY-02/03/04/05 are resolved in current source.
 */
const prompt = loadPrompt('scenario-prompts/06-honey-farmer.md');

/** The farm office with the Apiary desk open. */
async function apiaryDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Apiary');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open one Apiary tab by its exact player label. */
async function apiaryTab(page: Page, tab: string): Promise<Locator> {
  const office = await apiaryDesk(page);
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Planning an extraction is visibly distinct from the Evening harvest that mints a lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    // The desk exists with its five real tabs and an honest empty hive list.
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    await expect(
      office.getByText('No hives yet. Place a hive near bloom to start a forage record.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: extraction planning and the Evening harvest are one undifferentiated button list - no surface says "this creates no lot", and there is no Honey tab to show the reduced colony honey beside the missing lot; the engine now distinguishes them (HNY-02 resolved: extraction returns mintsLot false and harvest is Evening-only)',
    );
    await expect(office.getByText(/no lot created/i)).toBeVisible();
    await expect(office.getByText(/harvest in the evening/i)).toBeVisible();
  });

  test('A treatment shows its honey withdrawal before it is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    // Withdrawals are at least counted in the header.
    await expect(office.getByText('Withdrawals', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the treat flow is the generic action form - the withdrawal appears only after it exists, and no dialog previews supers affected or the withdrawal end date before applying',
    );
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
  });

  test('A contract offer shows field, bloom window, hives required and the booking-fee fallback before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    // The pollination tab is real, with overlap and contract cards.
    await expect(office.getByText('Pollination overlap', { exact: true })).toBeVisible();
    await expect(office.getByText('No pollination contract records.')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Contracts tab and no offer card - contract records are twelve id/label rows with no field, bloom window, required hives, fee or booking-fee fallback',
    );
    await expect(office.getByText(/bloom window/i)).toBeVisible();
    await expect(office.getByText(/booking fee/i)).toBeVisible();
  });

  test('Honey oversupply, carryover and buyer standing are visible before a lot is sold.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByText('Honey (kg)', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sell tab and no buyer-capacity or lot-hold surface - oversupply, carryover and standing are scattered hive facts at best; grade and buyer standing do route now (HNY-03 resolved)',
    );
    await expect(office.getByText(/oversupply/i)).toBeVisible();
    await expect(office.getByText(/carryover/i)).toBeVisible();
  });

  test('A colony loss states its cause and the stores left.', async ({ page }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByText('Winter high risk', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: winter loss is a risk chip, never a cause-and-stores card, and the season recap never counts losses',
    );
    await expect(office.getByText(/colony loss|winter loss/i)).toBeVisible();
  });

  test('Storage capacity is checked before harvest, not after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByText('Honey (kg)', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the harvest is the same filtered action list as extraction - no preview checks honey-house storage capacity before minting a lot; HNY-06 lets manage_bees storage revalue a honey lot from caller inputs',
    );
    await expect(office.getByText(/storage capacity|capacity left/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the apiary surface; hives, lots and buyers are pickers labelled by strength, grade and channel.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    test.fail(
      true,
      'gap: hive, lot and buyer choices are not pickers labelled by strength, grade and channel - contracts and colony records render ids in monospace',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/strength/i).first()).toBeVisible();
  });

  test('Every number (mites per 100 bees, kg honey, withdrawal days, hives, fee) is bounded, unit-labelled and defaulted where safe; a missing mite count says "not inspected", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByText('Honey (kg)', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: an uninspected hive silently drops the mite row, so absence reads as zero - the mite figure has no unit (mites per 100 bees) and no inspection date',
    );
    await expect(office.getByText(/not inspected/i)).toBeVisible();
  });

  test('The treat, harvest and contract dialogs show the deal - cost, withdrawal, lot or fee, cash after - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    test.fail(
      true,
      'gap: the treat, harvest and contract dialogs are the generic action dialog and receipt - no deal lines (withdrawal, lot or fee, cash after) are previewed; HNY-08 rejects the labourRateCentsPerHour the handler reads',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('With the treat dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the treat dialog needs a colony on the farm, and a fresh farm has none - and the apiary tablist has no arrow/Home/End key handling',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /treat/i })).toBeVisible();
  });

  test('A test names the extraction-versus-harvest distinction: planning an extraction creates no lot, and only the Evening harvest mints one.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no extraction plan action that states "no lot created", and no separate Evening harvest action that mints a lot',
    );
    await expect(office.getByText(/plan extraction/i)).toBeVisible();
    await expect(office.getByText(/mint/i)).toBeVisible();
  });
});
