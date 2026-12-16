import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Skid loader pallet forks - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop card "Skid loader pallet forks";
 * Plan-queue "Handle materials"; structure quick action; Inbox job report;
 * journal; Holdings.
 *
 * Analysis (Partially supported): the forks are a real catalog attachment with
 * three labelled prices, a fixed slot in the Loader bay and an engine
 * suitability table (lift/carry), but there is no material-handling chore or
 * pallet picker anywhere in the dashboard, no construct preview or receipt for
 * the +10% gain, no switch-time pill, no rated-load readout, and no attachment
 * detail for service, lay-up or resale.
 *
 * Results (prompt_results/entity-readiness/equipment/skid-loader): partially
 * functional - 1 medium (SKL-F01), 3 low (SKL-F02, SKL-F03, SKL-F04), 0 high;
 * the 0.5 h / 8 km/h switch, lift/carry suitability, 1.0 T rating gate and
 * +10% once-per-order guard are source-verified, but configure accepts an
 * unowned catalog attachment (SKL-F01) and no UI shows the rating or reserve.
 */
const prompt = loadPrompt('plan-prompt/equipment-41-skid-loader-forks.md');

/** Open the Equipment desk, where the loader bay and workshop live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** Open the farm shop on the equipment tab and search for the forks. */
async function forksInShop(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop).toBeVisible();
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .getByRole('textbox', { name: 'Search dealer machinery' })
    .fill('forks');
  const row = shop
    .getByRole('listitem')
    .filter({ hasText: /pallet forks/i })
    .first();
  await expect(row).toBeVisible();
  return row;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, mount, work and sell the forks without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: no forks attachment asset or buy, mount, work and sell flow exists in this session - start_work_order is a specialist form with no guided material-handling chore',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment workflow' }),
    ).toBeVisible();
  });

  test('They are distinct from the loader in Holdings and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no forks asset exists, so they cannot appear as their own Holdings row or NAV line beside the loader - the holdings list prints condition and "down" only',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment holdings' }),
    ).toBeVisible();
  });

  test('New/used/lease prices are labelled.', async ({ page }) => {
    await startFarm(page);
    const row = await forksInShop(page);
    // The dealer row already lists all three prices with their labels.
    await expect(row.getByText(/new \$/)).toBeVisible();
    await expect(row.getByText(/used \$/)).toBeVisible();
    await expect(row.getByText(/lease \$.*\/mo/)).toBeVisible();
  });

  test('Switch time is visible.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the loader bay only says the configure action quotes hours, and ATTACH_SWITCH_HOURS = 0.5 h / 8 km/h never appear as a pill or in the Mount flow (results stage 2: both are source-verified in checkMachineConfigure)',
    );
    await expect(office.getByText(/0\.5 h switch/)).toBeVisible();
    await expect(office.getByText(/8 km\/h/)).toBeVisible();
  });

  test('A construct order adds 10% exactly once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation').first()).toBeVisible();
    test.fail(
      true,
      'gap: no construct work order binds the loader and forks, so no +10% condition change can post or be shown once - the once-per-order guard lives only in the engine',
    );
    await expect(office.getByText(/once per work order/i)).toBeVisible();
  });

  test('Fuel comes from the loader tank with the reserve respected.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no loader tank, fuel share or 5 L reserve line is shown for an attachment job',
    );
    await expect(office.getByText(/70 L tank/)).toBeVisible();
    await expect(office.getByText(/5 L reserve/i)).toBeVisible();
  });

  test('Service/repair/lay-up settle once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Workshop')).toBeVisible();
    test.fail(
      true,
      'gap: no forks asset exists, so service, repair and lay-up cannot be performed on them or shown to settle once (results: the attachment is a catalog label with no ownership check - SKL-F01)',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment service receipt' }),
    ).toBeVisible();
  });

  test('Refusals are specific and safe.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no attachment job can be attempted, so no specific refusal (and no proof nothing changed) is shown - IMPLEMENT_INCOMPATIBLE falls through to the humanised fallback',
    );
    await expect(office.getByText(/This job needs the bucket/)).toBeVisible();
  });

  test('The AI cockpit can replay the job.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a forks job',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or attachment id appears on a player surface; the pallet or lot is picked by name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: raw ids are printed in the fleet list, and no pallet or lot picker exists that names what is moved',
    );
    await expect(
      office.getByRole('region', { name: 'Material picker' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (m, h, L, %, $); the used price shows condition 58% and 2,000 h before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const row = await forksInShop(page);
    await expect(row.getByText(/new \$/)).toBeVisible();
    test.fail(
      true,
      'gap: the dealer row shows only the used price - DealerMachineView carries no condition or hours, though the engine mints used units at 58% and 2,000 h',
    );
    await expect(row.getByText(/2,000 h/)).toBeVisible();
  });

  test('The job preview shows condition before → after, switch time and fuel against the 70 L tank with the reserve respected, and the receipt stays in the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no job preview exists with a before → after condition, switch time, fuel against the 70 L tank or a receipt that stays in the dialog',
    );
    await expect(
      office.getByRole('region', { name: 'Job preview' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, controls are 44 px targets, and axe reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the three-slot bay and job card do not exist, so their 360 px layout and axe result cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Job preview' }),
    ).toBeVisible();
  });

  test('A test names the once-per-order +10% gain and the wrong-attachment refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no work order can complete once and no wrong-attachment refusal exists to name (results: SKL-F03 Low - cold exposure has no hard six-exposure annual cap)',
    );
    await expect(office.getByText(/This job needs the bucket/)).toBeVisible();
  });
});
