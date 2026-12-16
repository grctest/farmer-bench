import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, keyboardShortcuts, noOverflow360 } from '../../support/probes.ts';

/**
 * Ornamental/sunflower cut flowers - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cut sunflowers" field card with a bloom
 * meter, a Pollination chip and a Hive card; a Florist Orders inbox.
 *
 * Analysis (Partially supported): the crop exists as its own ornamental id
 * with bunch pricing and florist grades, and the field strip already names
 * pollination shortfall and a bee hazard, but the "not seed oil" distinction,
 * the hive card, the stem-quality outlook, the cooler check and the shared
 * Sclerotinia rotation warning have no dedicated surface.
 *
 * Results (prompt_results/entity-readiness/crops/ornamental-sunflower):
 * overall Partially functional; technical support partially functional and
 * economic result not established; stages 1, 3, 7, 9, 10 and 12 functional, 2,
 * 4, 5, 6, 8 and 11 partially functional and 13 not verifiable; findings 1
 * high, 5 medium, 2 low - florist demand (120-480 bunches) is far below the
 * 5,400 bunch/ac ceiling (OS-01), the cut-time cooler gate is
 * serviceability-only (OS-02) and pollination moves bunch yield but not grade
 * (OS-05).
 */
const prompt = loadPrompt('plan-prompt/crops-17-ornamental-sunflower.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The crop is clearly labelled as cut flowers, distinct from oilseed sunflower, everywhere it appears.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Both crops are listed by name, but with nothing to tell them apart.
    const ornamental = office
      .getByText('Ornamental sunflowers (cut stems)')
      .first();
    await expect(ornamental).toBeVisible();
    await expect(office.getByText('Sunflowers', { exact: true }).first()).toBeVisible();
    await expect(ornamental).not.toHaveText(/oil/);
    test.fail(
      true,
      'gap: stage 1 Functional in the engine (distinct id, seed and plug SKUs, bunch unit, no bushel weight and no water-stress collapse onto oilseed) but on the player surface the only thing separating the ornamental crop from the oilseed crop is the catalog name - no repeated "cut flowers, not seed oil" sentence and no sunflower glossary entry exist',
    );
    await expect(
      office.getByText(/cut flowers, not seed oil/i).first(),
    ).toBeVisible();
  });

  test('Pollination has a visible, explained effect on stem or bloom quality.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: OS-05 (Medium; stage 4 Partially functional) - pollination changes incremental yield through pollinationFactor (a real 0.5 band) but evaluateFlowerQuality has no pollination input, so stem or bloom quality never responds; the guide card returns early unless the handling class is produce, so pollination_dependent never appears, and there is no hive card or stem-quality outlook',
    );
    await expect(page.getByText(/Hive nearby|No hive/i).first()).toBeVisible();
  });

  test('All quantities are in stems or bunches, never bushels or pounds.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Handbook' }).click();
    const handbook = page.getByRole('dialog', { name: 'Farm handbook' });
    await handbook.getByRole('textbox', { name: 'Search the handbook' }).fill('bunch');
    await expect(
      handbook.getByText(/The sale unit for cut flowers/),
    ).toBeVisible();
    await handbook.getByRole('button', { name: 'Close' }).click();
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: stage 9 Functional in the engine (integer bunch lots under FLOWER_SALE_UNIT, no bushel or pound conversion in settlement) but the crop card publishes only a seed rate (seeds/ac) - no stem or bunch quantity is shown anywhere on the flower surfaces',
    );
    await expect(page.getByText(/\d+ (bunches|stems)\b/).first()).toBeVisible();
  });

  test('Cutting is gated on the bloom stage and the reason for a block is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    await expect(office.getByText('Not ready')).toBeVisible();
    test.fail(
      true,
      'gap: OS-06 (Medium; stage 8 Partially functional) - repeat-cut harvesting is gated on flowering inside a cut window, but the refusal is the generic "crop is not mature" copy, no bloom stage or cut window is projected, and predictedFloweringDay is not recomputed after a cut',
    );
    await expect(
      office.getByText(/bloom stage|not ready to cut/i).first(),
    ).toBeVisible();
  });

  test('Cooler capacity and freshness are visible before and after a cut.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: OS-02 (Medium; stage 11 Partially functional) - the cut-time cooling gate is serviceability-only, the minted lot is not linked to the cooler (no storageStructureId), and the bench shows holding temperatures only from held lots - no capacity in bunches, shelves or freshness is shown before or after a cut',
    );
    await expect(page.getByText(/cooler capacity|freshness/i).first()).toBeVisible();
  });

  test('Grades and prices are inspectable before sale.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The bunch price is published on the board.
    const flowerRow = office
      .getByRole('list', { name: 'Commodity prices' })
      .getByRole('listitem')
      .filter({ hasText: /sunflower_flowers|ornamental sunflower/i })
      .first();
    await expect(flowerRow).toBeVisible();
    await expect(flowerRow).toContainText(/\/bunch/);
    test.fail(
      true,
      'gap: OS-01 (High, economic; stage 10 Functional) - the board shows one bunch price (900¢/bunch) and the A/B/C ladder with its cull price is explicitly not projected, so no grade is inspectable before a sale, and florist demand (120-480 bunches per crop-year) caps the premium channel far below the 5,400 bunch/ac ceiling',
    );
    await expect(
      office.getByText(/price per bunch|grade ladder/i).first(),
    ).toBeVisible();
  });

  test('Keyboard-only play completes the loop.', async ({ page }) => {
    await startFarm(page);
    await keyboardShortcuts(page);
    test.fail(
      true,
      'gap: the global shortcuts work, but the hive-spray-cut-grade-cool-sell loop does not exist to complete by keyboard, and OS-02 leaves the cooler step unlinked and uncapacity-checked',
    );
    await expect(page.getByRole('button', { name: /Cut stems/ })).toBeVisible();
  });

  test('Hive density, spray rate and sell quantity are bounded, unit-labelled and defaulted; none accepts free text where a picker exists.', async ({
    page,
  }) => {
    await startFarm(page);
    const hive = await openAction(page, 'manage-bees');
    await expect(hive.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 Partially functional - the hive is a real capacity input (effectiveHiveCount feeds pollinationFactor) and bloomSprayHiveRisk is surfaced by the engine, but the manage-bees form has no hive-density control for a flower field and no flower sale form exists - nothing is bounded or defaulted to a safe value',
    );
    await expect(
      page.getByRole('spinbutton', { name: /hives per acre/i }),
    ).toBeVisible();
  });

  test('The hive and spray dialogs show cost, effect range and the bee hazard before commitment, and each ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByLabel('Product')).toBeVisible();
    await expect(spray.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: OS-03 (Medium; stage 4 Partially functional) - the spray dialog shows no bee hazard and no effect range, and the hive arrangement dialog does not exist: the engine refuses a bloom-restricted spray while colonies forage, but only after submission, and rain or wind damage on open blooms is hardcoded to zero',
    );
    await expect(spray.getByText(/bee hazard/i).first()).toBeVisible();
  });

  test('Every quantity on every surface reads in stems or bunches - a bushel or pound label fails the test.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const flowerRow = office
      .getByRole('list', { name: 'Commodity prices' })
      .getByRole('listitem')
      .filter({ hasText: /sunflower_flowers|ornamental sunflower/i })
      .first();
    await expect(flowerRow).toContainText(/\/bunch/);
    await expect(flowerRow).not.toContainText(/\bbu\b|\blb\b/);
    test.fail(
      true,
      'gap: stage 1/9 Functional in the engine (bunch unit, integer bunch lots, no bushel conversion) but on the player surface only bunch pricing exists - the harvest quantity on the lot and the cut surface are not projected in stems or bunches',
    );
    await expect(page.getByText(/\d+ bunches?\b/i).first()).toBeVisible();
  });

  test('The cut review and florist panel at 360 px have no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: OS-02/OS-03 (Medium; stage 11 Partially functional) - neither the cut review nor the florist panel is rendered for a fresh farm, so there is no surface to test for 360 px fit or axe, and the cooler link and rain grade are both missing',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /cut review|florist/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
