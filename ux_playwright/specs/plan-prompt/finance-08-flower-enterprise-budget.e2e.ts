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
 * Flower enterprise budget - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Flower enterprise` card with three tabs -
 * `This week`, `Season to date`, `Per crop`. The card is also a chore group:
 * `Plan a cut`, `Harvest flowers`, `Grade and pack`, `Sell bunches`. Margin
 * changes appear in the `Journal` and a weekly `Enterprise report` in the
 * `Inbox`.
 *
 * Analysis (Partially supported): the Florist bench already prints an
 * engine-owned budget with revenue, cost, margin, labour, cooler, packing and
 * cull loss, per-crop rows with a provenance cost stack, demand headroom, a
 * grade-mix bar, cull rows and a sale gate; but it hides when the enterprise is
 * empty, has no week/season split, no margin bridge, no demand meter, no cut
 * preview, no weekly report and no asset/NAV panel, and none of the flower
 * tools appear as guided actions.
 *
 * Results (prompt_results/entity-readiness/finance/flower-enterprise-budget):
 * partially functional - 3 high (FBE-07, FBE-08, FBE-09), 2 medium (FBE-10,
 * FBE-11); the budget, demand ledger, once-keyed florist settlement, cull
 * refusal and cooler NAV are live, but the cost stack omits seed, fertility and
 * cutter hire (FBE-07), the demand cap is bypassed at other outlets (FBE-08)
 * and the florist settlement skips the lien guard (FBE-09).
 */
const prompt = loadPrompt('plan-prompt/finance-08-flower-enterprise-budget.md');

/** Open the Money desk and wait for the flower enterprise panel. */
async function money(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Flower enterprise' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between gross bunch revenue and net margin.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the card is an empty state, and even with activity it lists revenue, cost and margin without explaining gross versus net or showing a per-bunch margin',
    );
    await expect(office.getByText(/per bunch/)).toBeVisible();
  });

  test('Every cost in the stack is traceable to a ledger line or a lost-revenue explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cost stack is rendered, so no cost can be traced to a ledger line or a lost-revenue explanation (results: FBE-07 High - the budget stack has only labour, cooler, packing and cull loss)',
    );
    await expect(office.getByText(/cost stack/i)).toBeVisible();
  });

  test('Demand headroom is visible before the player commits to a cut.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no demand meter or headroom figure is shown before a cut - headroom is text on the bench and a cut has no planner (results: FBE-08 High - the cap is enforced only at the florist outlet, seeded 120-480 bunches per crop/year)',
    );
    await expect(office.getByText(/demand headroom/i)).toBeVisible();
  });

  test('Cull is never counted as first-grade revenue and unsold bunches still show their cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no grade board or unsold-bunch cost line exists, so cull is neither shown nor excluded from first-grade revenue (results: FBE-10 Medium - a partial settlement silently re-grades leftovers to cull with no ledger write-down)',
    );
    await expect(office.getByText(/cull share/i)).toBeVisible();
  });

  test('The cooler and grading assets count once in NAV.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no asset panel labels the cooler or grading line as counting once in NAV (results: the cooler is a registered infrastructure asset counted once by computeNav - FBE-05 resolved)',
    );
    await expect(office.getByText(/Counts in NAV/)).toBeVisible();
  });

  test("The AI cockpit can replay the model's cut-to-sale choices and the resulting margin bridge.", async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of cut-to-sale choices or the margin bridge',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the enterprise card, ticket or report; grades read A/B/C/cull as words.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the enterprise card is an empty state with no grade board, and records elsewhere print raw ids',
    );
    await plainLanguage(page);
    await expect(
      page.getByRole('dialog', { name: 'Farm office' }).getByText('Grade board'),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (stems, bunches, $, %, nights), with per-bunch and per-acre always named.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no stems, bunches, nights or per-acre figures are rendered to bound or label',
    );
    await unitsOnNumbers(page);
    await expect(page.getByRole('dialog').getByText(/per acre/)).toBeVisible();
  });

  test('The cost stack and margin bridge reconcile to ledger lines, and the assets count once in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cost stack or margin bridge is rendered, so neither can reconcile to the ledger or NAV (results: FBE-11 Medium - revenue is memo-matched and cooler capital is not year-scoped)',
    );
    await expect(
      office.getByRole('region', { name: 'Margin bridge' }),
    ).toBeVisible();
  });

  test('The cut preview shows demand headroom and cooler space before commitment, and the sale ends in a ticket receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cut preview exists with demand headroom or cooler space, and no sale ticket receipt follows',
    );
    await expect(
      office.getByRole('region', { name: 'Cut preview' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    test.fail(
      true,
      'gap: the cost stack and margin bridge do not exist, so their 360 px layout and axe result cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Margin bridge' }),
    ).toBeVisible();
  });

  test('A test names the cull-not-grade-A rule and the demand-cap fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cull rule and no demand-cap fallback are surfaced on the card (results: cull is QUALITY_REFUSED at the florist; CAPACITY_EXCEEDED with hold_flowers is the fallback at that one outlet)',
    );
    await expect(office.getByText(/Demand cap reached/)).toBeVisible();
  });
});
