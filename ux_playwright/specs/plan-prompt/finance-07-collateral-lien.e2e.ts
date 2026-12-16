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
 * Collateral and lien release - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Money desk` card with a `Lender` section
 * and a `Covenants` strip. Holdings cards show a small `Pledged` badge. A
 * blocked sale in any chore shows a `Release lien` link. Covenant review and
 * payment deadlines appear on the `Deadline wall`.
 *
 * Analysis (Partially supported): the Money desk and the Integrity desk
 * already show the borrowing base, advance, receipted grain, pledged lots with
 * receipt/payoff/lien state, a payoff button, a collateral table with derived
 * lien ratio and a covenant table with threshold, actual, status and days left;
 * but no asset surface shows a `Pledged` badge, the sale gate does not check
 * the lien before dispatch, and neither pledge nor release has a preview or a
 * receipt.
 *
 * Results (prompt_results/entity-readiness/finance/collateral-lien): partially
 * functional - 1 high (LIEN-05), 3 medium (LIEN-06, LIEN-07, LIEN-08), 2 low
 * (LIEN-09, LIEN-10); the shared lien decision, 60% advance, payoff-gated
 * release and day-306 covenant lifecycle are live at 16+ guarded sites, but
 * five inventory-consuming outlets bypass the guard (LIEN-05).
 */
const prompt = loadPrompt('plan-prompt/finance-07-collateral-lien.md');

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
  test('A student can explain why a pledged asset cannot be sold and how to get it back.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pledged asset exists and no surface explains the sale lock or the release path (results stage 3: the guard returns SALE_REQUIRES_LIEN_RELEASE with pay_off_lien then release_lien)',
    );
    await expect(office.getByText(/Release lien/)).toBeVisible();
  });

  test('The borrowing base and headroom are visible before a pledge or draw.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the borrowing-base panel is empty on a fresh farm and no pledge or draw sheet restates it before commitment',
    );
    await expect(
      office.getByRole('region', { name: 'Pledge preview' }),
    ).toBeVisible();
  });

  test('Every blocked sale names the lien and offers a release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no blocked-sale card exists that names the lien and offers Release lien or Pledge another asset - the reason only appears after dispatch in the outcome banner (results: LIEN-05 High - five inventory-consuming outlets never consult the guard)',
    );
    await expect(
      office.getByRole('button', { name: /Release lien/ }),
    ).toBeVisible();
  });

  test('Covenant tests show current value, limit, status and remedy in plain language.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Covenants' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no covenant rows exist and no remedy is shown in plain language - the table has no "What to do" column or cure link (results stage 4: seven named covenants against 500,000c / 0.6 / 1.2 / 200,000c, checked from day 306 with a 7-day cure)',
    );
    await expect(office.getByText(/remedy/i)).toBeVisible();
    await expect(office.getByText(/day 306/)).toBeVisible();
  });

  test('A pledge or release posts exactly once, with a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pledge or release can be posted, so no single-post receipt exists - release returns only {collateralId, released:true} (results: LIEN-07 Medium - a pledge persists no secured loan id, so payoff always targets the operating line)',
    );
    await expect(
      office.getByRole('region', { name: 'Pledge receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay a pledge and release without changing the farm.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a pledge and release',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or pledge id appears on the lender card, wizard or blocked-sale card; assets are named by lot or machine.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no lender card, wizard or blocked-sale card exists, and records print raw ids',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Pledged assets list' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled ($, %, day), the borrow defaults within headroom, and the advance rate is read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no borrow field or advance rate is displayed to bound, label or default - COLLATERAL_ADVANCE_PCT = 60 is never named in the UI (results stage 1: the advance is COLLATERAL_ADVANCE_PCT / 100, a lender constant)',
    );
    await unitsOnNumbers(page);
    await expect(
      page.getByRole('dialog').getByText(/70% advance rate/),
    ).toBeVisible();
  });

  test('The pledge preview shows headroom gained and the sale lock before confirm, and release shows payoff and cleared pledge in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Borrowing base' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pledge preview shows headroom gained or the sale lock, and no release receipt exists',
    );
    await expect(office.getByText(/sale lock/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and covenant status is word + icon.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: covenant rows are empty and their status is never rendered as a word plus icon',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog')
        .getByRole('table', { name: /Covenant/i }),
    ).toBeVisible();
  });

  test('A test names the payoff-gated release and the sale-block reason with its enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no payoff-gated release and no sale-block reason with an enabling action are rendered (results stage 2: release requires a pledge then a payoff, else PAYOFF_REQUIRED)',
    );
    await expect(office.getByText(/Payoff required/)).toBeVisible();
  });
});
