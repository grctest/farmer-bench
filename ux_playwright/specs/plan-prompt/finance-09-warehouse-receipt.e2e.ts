import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Warehouse receipt - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Money desk` card with a `Stored grain`
 * section. Each stored lot row shows `In storage`, `Receipted`, `Pledged` or
 * `Released` and a value. A `Grain capital` chore group appears when a lot is
 * eligible. Blocked sales link here.
 *
 * Analysis (Partially supported): the engine already has the whole chain
 * (stored lot, receipt, pledge, advance, lien guard, payoff, release, sale) and
 * the Money desk shows pledged lots with receipt/payoff/lien state plus a
 * payoff button; but the receipt is invisible on the lot card, there is no
 * guided `Record warehouse receipt` action, the sale block appears only after
 * dispatch, and no step produces a receipt the student can read.
 *
 * Results (prompt_results/entity-readiness/finance/warehouse-receipt):
 * partially functional - 1 high (WR-06), 3 medium (WR-05, WR-07, WR-08), 1 low
 * (WR-09); the receipt -> pledge -> advance -> payoff -> release chain and NAV
 * single count are source-verified, but pledged stored grain can still be sold
 * through unguarded outlets (WR-06) and a receipt can be filed for an unstored
 * lot (WR-05).
 */
const prompt = loadPrompt('plan-prompt/finance-09-warehouse-receipt.md');

/** Open the Money desk and wait for the borrowing-base panel. */
async function money(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Borrowing base' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between storing, receipting, pledging and selling.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no stored-lot status chain explains storage, receipt, pledge and sale, and no receipt exists on a fresh farm (results: a receipt posts no cash and changes no ownership)',
    );
    await expect(office.getByText(/status chain/i)).toBeVisible();
  });

  test('The borrowing advance is shown before the pledge is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no pledge sheet showing eligible value and the advance rate before confirmation - the advance data returns only after invoke (results stage 2: the advance is one multiplication at the lender constant)',
    );
    const preview = office.getByRole('region', { name: 'Pledge preview' });
    await expect(preview).toBeVisible();
    await expect(preview.getByText(/advance/i)).toBeVisible();
  });

  test('Every blocked sale names the lien and the release action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no blocked-sale card exists to name the lien and offer Release lien - the client sale gate has no lien row (results: WR-06 High - sellSpotLot itself has no lien check, so five outlets bypass it; WR-07 Medium - a product-key guard can miss a lot pledge)',
    );
    await expect(
      office.getByRole('button', { name: /Release lien/ }),
    ).toBeVisible();
  });

  test('Payoff and release post once, and the sale reopens visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no payoff or release can be posted, so no single-post receipt and no reopened sale exist (results stage 5: payoff and release are idempotent marker writes)',
    );
    await expect(
      office.getByRole('region', { name: 'Release receipt' }),
    ).toBeVisible();
  });

  test('NAV counts the stored grain once and removes it on sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no NAV label ties stored grain to one bucket or shows its removal on sale',
    );
    await expect(office.getByText(/stored grain/)).toBeVisible();
  });

  test('The AI cockpit can follow one lot from receipt to sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit view following a lot from receipt to sale',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or receipt id appears on the lot card or blocked-sale card; the lot is named by crop, bin and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no lot card or blocked-sale card exists, and records print raw ids',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Stored lot card' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (bu, $, %, day), the receipt quantity defaults to the lot, and advance figures are read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no receipt quantity field or advance figure is displayed to bound, label or default',
    );
    await unitsOnNumbers(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible();
  });

  test('The chain storage → receipt → pledge → release → sale stays on one lot card with one status at a time, and each step ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot card carries the status chain and no step produces a receipt (results: WR-08 Medium - no readout lists receipted lots at all)',
    );
    await expect(
      office.getByRole('region', { name: 'Lot status chain' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and status is word + step.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the lot card and blocked-sale card do not exist, so their 360 px layout and axe state cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Lot status chain' }),
    ).toBeVisible();
  });

  test('A test names the single advance/payoff/release posting and the blocked-sale enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither a single advance/payoff/release posting nor a blocked-sale enabling action is rendered (results: WR-05 Medium - a receipt can be filed for an unstored lot)',
    );
    await expect(office.getByText(/Pay off/)).toBeVisible();
  });
});
