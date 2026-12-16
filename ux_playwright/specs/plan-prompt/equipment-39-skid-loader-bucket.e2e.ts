import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Skid loader bucket - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop card "Skid loader bucket"; Plan-queue
 * chore "Work on structure"; structure quick action "Send loader"; Inbox
 * construction report; journal; Holdings attachment slot.
 *
 * Analysis (Partially supported): the bucket is a real catalog machine with its
 * own price, condition, fuel share and a three-slot loader bay, and the engine
 * enforces attachment matching, 0.5 h switch time, mud wear and a
 * once-per-order 10% construct gain, but there is no guided construct job, no
 * +10% preview, no order receipt, and the used bucket's condition and hours are
 * invisible at the till.
 *
 * Results (prompt_results/entity-readiness/equipment/skid-loader): partially
 * functional - 1 medium (SKL-F01), 3 low (SKL-F02, SKL-F03, SKL-F04), 0 high;
 * the switch math, suitability/overload gates, +10% once-per-order guard and
 * repair-after-construct chain are source-verified, but configure accepts an
 * unowned catalog attachment (SKL-F01) and the bay shows no hours or reserve.
 */
const prompt = loadPrompt('plan-prompt/equipment-39-skid-loader-bucket.md');

/** Open the Equipment desk, where the loader bay and workshop live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** Open the farm shop on the equipment tab and search for the bucket. */
async function bucketInShop(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop).toBeVisible();
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .getByRole('textbox', { name: 'Search dealer machinery' })
    .fill('bucket');
  const row = shop
    .getByRole('listitem')
    .filter({ hasText: /skid loader bucket/i })
    .first();
  await expect(row).toBeVisible();
  return row;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, mount, work and sell the bucket without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('button', { name: 'Guided machine care' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bucket attachment asset or buy, mount, work and sell flow exists in this session - start_work_order is a specialist form with no guided construct chore',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment workflow' }),
    ).toBeVisible();
  });

  test('The bucket is distinct from the loader and appears separately in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no bucket asset exists, so it cannot appear as its own Holdings row or NAV line beside the loader',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment holdings' }),
    ).toBeVisible();
  });

  test('The three prices are labelled new/used/lease.', async ({ page }) => {
    await startFarm(page);
    const row = await bucketInShop(page);
    // The dealer row already lists all three prices with their labels.
    await expect(row.getByText(/new \$/)).toBeVisible();
    await expect(row.getByText(/used \$/)).toBeVisible();
    await expect(row.getByText(/lease \$.*\/mo/)).toBeVisible();
  });

  test('The switch time and travel are shown.', async ({ page }) => {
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

  test('A construct order changes structure condition by 10% exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation').first()).toBeVisible();
    test.fail(
      true,
      'gap: no construct work order binds the loader and bucket, so no +10% condition change can post or be shown once - the once-per-order guard lives only in the engine',
    );
    await expect(office.getByText(/once per work order/i)).toBeVisible();
  });

  test('Fuel comes from the loader tank and the reserve is respected.', async ({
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

  test('Wear, service, repair and lay-up are reachable and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Workshop')).toBeVisible();
    test.fail(
      true,
      'gap: no bucket asset exists, so wear, service, repair and lay-up cannot be performed on it or shown to settle once (results: the attachment is a catalog label with no ownership check - SKL-F01)',
    );
    await expect(
      office.getByRole('region', { name: 'Attachment service receipt' }),
    ).toBeVisible();
  });

  test('Refusals are specific and non-destructive.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no attachment job can be attempted, so no specific refusal (and no proof nothing changed) is shown - IMPLEMENT_INCOMPATIBLE falls through to the humanised fallback',
    );
    await expect(
      office.getByText(/This job needs a different attachment/),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the same job.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a construct job',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw attachment or structure id appears; the bucket and structure are picked with names and condition.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    test.fail(
      true,
      'gap: structure ids are printed raw across the fleet, and no attachment or structure picker presents names with condition',
    );
    await noEngineIds(page);
  });

  test('New, used and lease prices are labelled, and the used one shows condition and hours beside its number.', async ({
    page,
  }) => {
    await startFarm(page);
    const row = await bucketInShop(page);
    // The three labels are real; the used line carries no condition or hours.
    await expect(row.getByText(/new \$/)).toBeVisible();
    await expect(row.getByText(/used \$/)).toBeVisible();
    test.fail(
      true,
      'gap: the dealer row shows only the used price - DealerMachineView carries no condition or hours, though the engine mints used units at 58% and 2,000 h',
    );
    await expect(row.getByText(/2,000 h/)).toBeVisible();
  });

  test('The construct job card shows the +10% preview, hours, fuel and site multiplier before binding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no construct job card exists with a +10% preview, hours, fuel or site multiplier before binding (results stage 3: mud multiplies wear by 2.5 and the per-order wear cap is 5 points)',
    );
    await expect(office.getByText(/site multiplier/i)).toBeVisible();
  });

  test('The construct order ends in a receipt with condition before/after and a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no construct order can settle, so no receipt with condition before/after and a next step is produced',
    );
    await expect(
      office.getByRole('region', { name: 'Construct receipt' }),
    ).toBeVisible();
  });

  test('A test asserts a repeated work order grants no second 10%.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Fleet')).toBeVisible();
    test.fail(
      true,
      'gap: no work order can be completed once, let alone repeated, so the "no second 10%" rule cannot be exercised - the guard on lastConstructWorkOrderId is engine-only',
    );
    await expect(office.getByText(/already complete/i)).toBeVisible();
  });
});
