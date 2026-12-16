import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Skid loader blade - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop card "Skid loader blade"; Plan-queue
 * "Grade the yard" / "Clear snow"; structure quick action; Inbox job report;
 * journal; Holdings.
 *
 * Analysis (Partially supported): the blade is a real catalog attachment with
 * three labelled prices and a fixed slot in the Loader bay, and the engine can
 * require it by id and grant +10 structure condition once per construct order;
 * but Guided Farm has no construct chore, job preview or in-dialog receipt, the
 * bay never shows the 0.5 h / 8 km/h switch, the attachment has no detail page
 * for service, lay-up or sale, and no surface warns about wet-site wear or the
 * 5 L reserve.
 *
 * Results (prompt_results/entity-readiness/equipment/skid-loader): partially
 * functional - 1 medium (SKL-F01), 3 low (SKL-F02, SKL-F03, SKL-F04), 0 high;
 * the switch quote, suitability/overload gates, +10% once-per-order guard and
 * repair-after-construct chain are source-verified, but configure accepts an
 * unowned catalog attachment (SKL-F01) and no surface shows the used condition
 * or the six-exposure cold cap (SKL-F03).
 */
const prompt = loadPrompt('plan-prompt/equipment-40-skid-loader-blade.md');

/** Open the Equipment desk, where the loader bay and workshop live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** Open the farm shop on the equipment tab and search for the blade. */
async function bladeInShop(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop).toBeVisible();
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .getByRole('textbox', { name: 'Search dealer machinery' })
    .fill('blade');
  const row = shop
    .getByRole('listitem')
    .filter({ hasText: /skid loader blade/i })
    .first();
  await expect(row).toBeVisible();
  return row;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, mount, work and sell the blade without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: no blade attachment asset or buy, mount, work and sell flow exists in this session - start_work_order is a specialist form with no guided construct chore',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment workflow' }),
    ).toBeVisible();
  });

  test('It is distinct from the loader in Holdings and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no blade asset exists, so it cannot appear as its own Holdings row or NAV line beside the loader',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment holdings' }),
    ).toBeVisible();
  });

  test('New/used/lease prices are labelled.', async ({ page }) => {
    await startFarm(page);
    const row = await bladeInShop(page);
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
      'gap: no construct work order binds the loader and blade, so no +10% condition change can post or be shown once - the once-per-order guard lives only in the engine',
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
      'gap: no blade asset exists, so service, repair and lay-up cannot be performed on it or shown to settle once (results: the attachment is a catalog label with no ownership check - SKL-F01)',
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
      'gap: the Guided Farm has no AI cockpit replay of a blade job',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or attachment id appears on the shop card, job card or receipt; ids stay in the title.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no shop card, job card or receipt exists, and raw ids are printed in the fleet list rather than confined to a title attribute',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment shop card' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (m, h, L, %, $); the used price shows condition 58% and 2,000 h before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const row = await bladeInShop(page);
    await expect(row.getByText(/new \$/)).toBeVisible();
    test.fail(
      true,
      'gap: the dealer row shows only the used price - DealerMachineView carries no condition or hours, though the engine mints used units at 58% and 2,000 h',
    );
    await expect(row.getByText(/2,000 h/)).toBeVisible();
  });

  test('The construct order shows condition before → after, switch time and fuel estimate with the reserve before it binds, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no construct order exists with a before → after condition preview, switch time, fuel estimate or in-dialog receipt',
    );
    await expect(
      office.getByRole('region', { name: 'Construct receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, slots and buttons are 44 px targets, and axe reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the loader bay slots and construct job card do not exist, so their 360 px layout and axe result cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Construct job' }),
    ).toBeVisible();
  });

  test('A test names the once-per-order condition gain and the reserve-fuel refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no work order can complete once and no reserve-fuel refusal exists to name (results: SKL-F02 Low - cold wear is ×4 in source, not the prompt\'s ×2)',
    );
    await expect(office.getByText(/5 L fuel reserve/)).toBeVisible();
  });
});
