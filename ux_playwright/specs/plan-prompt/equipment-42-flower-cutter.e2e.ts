import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower cutter - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop card "Flower cutting implement"; field
 * quick action "Cut flowers"; Plan-queue chore; Inbox bunch report; journal;
 * cooler card; crew panel; suggestion "Cut before the rain".
 *
 * Analysis (Partially supported): the cutter is a real catalog machine with the
 * exact two-crop scope, a cut_flowers work order operation, a flower-cutter
 * specialty with per-acre hours, wages and PPE, a cooler gate at settlement,
 * and a strong post-harvest Florist bench; but there is no Guided cut flow, no
 * pre-cut dialog with crew, estimate and cooler space, no bloom-stage readout
 * (the engine does not publish it), and no pass card that keeps the labour
 * receipt.
 *
 * Results (prompt_results/entity-readiness/equipment/flower-cutter): partially
 * functional - 1 high (FC-H1), 2 medium (FC-M1, FC-M2), 1 low (FC-L1); the
 * cutter, its exact crop scope, 7-day lead, used 58%/2,000 h, per-cut labour
 * posting and cooler existence gate are source-verified, but the advertised
 * cut_flowers operation has no crop-scope gate and no settlement (FC-H1).
 */
const prompt = loadPrompt('plan-prompt/equipment-42-flower-cutter.md');

/** Open the Equipment desk, where the implement and crew work from. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** Open the farm shop on the equipment tab and search for the flower cutter. */
async function cutterInShop(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop).toBeVisible();
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .getByRole('textbox', { name: 'Search dealer machinery' })
    .fill('flower');
  const row = shop
    .getByRole('listitem')
    .filter({ hasText: /flower cutting/i })
    .first();
  await expect(row).toBeVisible();
  return row;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can acquire, crew, cut, cool and sell without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Workshop')).toBeVisible();
    test.fail(
      true,
      'gap: no flower cutter asset, crew binding, cut, cooler handoff or sale flow exists in this session - the harvest action is the generic "Harvest a field"',
    );
    await expect(
      office.getByRole('region', { name: 'Flower cutting workflow' }),
    ).toBeVisible();
  });

  test('The exact two-crop scope is enforced and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const row = await cutterInShop(page);
    // The scope is real and printed, but as raw crop ids.
    await expect(
      row.getByText('Crops: cut_flowers, sunflower_flowers'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the two-crop scope is enforced in the catalog and capability gate, but the shop prints raw crop ids with no words explaining that no combine or mower will do',
    );
    await expect(
      row.getByText(/only cuts cut flowers and sunflower/i),
    ).toBeVisible();
  });

  test('No combine/header/mower can complete a flower cut.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no flower cut can be attempted with any machine, so a combine or mower cannot be shown to be refused',
    );
    await expect(office.getByText(/combine cannot cut flowers/i)).toBeVisible();
  });

  test('Per-cut hours and wages are shown before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no pre-cut estimate of crew hours and wages exists, and no pass card posts the actuals - hours per acre and the wage posting stay engine-only (results: FC-M2 Medium - the settled cut requires machine_operator, not the flower-cutting specialty)',
    );
    await expect(office.getByText(/wage estimate/i)).toBeVisible();
  });

  test('A missing or unqualified crew blocks the cut.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no crew picker reports qualification or blocks a cut, and no refusal names the missing crew (results stage 4: the labour posting requires an employed worker, PPE and the shift cap)',
    );
    await expect(
      office.getByText(/qualified cutting crew is required/i),
    ).toBeVisible();
  });

  test('Bloom stage and rain affect grade.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no bloom-stage info or rain grade warning is rendered anywhere - the stand card says bloom stage is not published',
    );
    await expect(office.getByText(/Rain will lower the grade/i)).toBeVisible();
  });

  test('Cooler capacity gates the harvest.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no cooler capacity is shown or enforced at the cut - a full cooler only queues the order at settlement (results: FC-M1 Medium - the capacity gate is advisory, only existence/serviceability is checked)',
    );
    await expect(office.getByText(/cooler is full/i)).toBeVisible();
  });

  test('Wear/service/repair/lay-up/resale settle once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Workshop')).toBeVisible();
    test.fail(
      true,
      'gap: no cutter asset exists, so wear, service, repair, lay-up and resale cannot settle on it (results: FC-L1 Low - a mower-kind cutter is stamped with combine calibration at purchase)',
    );
    await expect(
      office.getByRole('region', { name: 'Cutter service receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the crew and grade decisions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of crew and grade decisions',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or crop id appears on a player surface; the two allowed crops read "Cut flowers" and "Sunflower flowers".', async ({
    page,
  }) => {
    await startFarm(page);
    const row = await cutterInShop(page);
    // Today the shop prints the raw crop ids.
    await expect(
      row.getByText('Crops: cut_flowers, sunflower_flowers'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: DealerMachineView carries ids only, so the shop prints cut_flowers and sunflower_flowers instead of "Cut flowers" and "Sunflower flowers"',
    );
    await expect(row.getByText(/Sunflower flowers/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (stems, bunches, h, $, °, days), and the crew size defaults to the available qualified crew.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no stem count, crew size or wage field exists to bound, label or default to the qualified crew',
    );
    await expect(
      office.getByRole('spinbutton', { name: /stems/i }),
    ).toBeVisible();
  });

  test('The pre-cut dialog shows estimate-labelled stems, hours, wages and cooler space before commitment, and the pass card is the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no pre-cut dialog exists with estimated stems, hours, wages and cooler space, and no pass card receipt follows',
    );
    await expect(
      office.getByRole('region', { name: 'Pre-cut review' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, crew and cooler targets are 44 px, axe is serious/critical clean, and names match visible content.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the pre-cut dialog and pass card do not exist, so their 360 px layout, target sizes and axe result cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Pre-cut review' }),
    ).toBeVisible();
  });

  test('A test names the combine/mower refusal as non-destructive with the cutter offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no combine or mower can be selected for a flower cut, so the non-destructive refusal with the cutter offered cannot be exercised (results: FC-H1 High - the cut_flowers operation settles nothing)',
    );
    await expect(
      office.getByText(/Only the flower cutting implement/i),
    ).toBeVisible();
  });
});
