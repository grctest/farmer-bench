import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Farm lender - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance -> Lender desk; credit health
 * header; package checklist; review-window timeline; covenant dashboard;
 * pledge and lien-release flows; standing badge; denial / returned-payment /
 * supplier-hold cards.
 *
 * Analysis (Partially supported): the lender is the deepest finance system in
 * the engine - review-window package terms, seven covenants, liens, standing
 * bands and guarantee pricing - and the Finance desk already shows a lender
 * shelf, credit line, borrowing base, collateral, covenants and obligations,
 * but there is no package checklist, review timeline, standing badge,
 * guarantee quote or action cards, so the six documents and the 80% limit /
 * +1 point spread consequence are invisible before filing.
 *
 * Results (prompt_results/entity-readiness/contractors/farm-lender):
 * partially functional; findings 3 high, 3 medium, 3 low - covenant markers are
 * permanent and not year-scoped (LENDER-01), pledged receipted grain is
 * double-counted in the draw ceiling (LENDER-02) and lien release is not bound
 * to the secured debt (LENDER-03); stage 12 economics are not established.
 */
const prompt = loadPrompt('plan-prompt/contractors-17-farm-lender.md');

/** The Money desk inside the Farm office (it carries the lender shelf). */
async function moneyDesk(page: Page) {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Portfolio' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can file a lender package inside the window and see their terms change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    // The deadline and covenant day are published before filing.
    await expect(office.getByRole('heading', { name: 'Obligations' })).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Credit line' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: file_lender_package is a raw specialist form with no curated action, no source links and no terms before -> after; the review window (days 1-30), the operating-line due day (275) and the covenant check (306) are only scattered deadline rows',
    );
    await expect(office.getByText(/line limit/i)).toBeVisible();
    await expect(office.getByText(/spread/i).first()).toBeVisible();
  });

  test('The six documents and their sources are visible, with missing items clearly marked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Obligations' })).toBeVisible();
    test.fail(
      true,
      'gap: the six LENDER_PACKAGE_DOCUMENTS and the computed missing list are never shown, so a student cannot see what to produce, where, or how many are attached (no "4 of 6" progress ring either)',
    );
    await expect(
      office.getByRole('region', { name: /package checklist/i }),
    ).toBeVisible();
    await expect(office.getByText(/missing/i).first()).toBeVisible();
  });

  test('An incomplete package shows the 80% limit and +1 point spread before and after filing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Borrowing base' })).toBeVisible();
    test.fail(
      true,
      'gap: nothing compares complete versus incomplete terms: INCOMPLETE_PACKAGE_LIMIT_PCT (80%) and INCOMPLETE_PACKAGE_SPREAD_PTS (+1) are engine constants that never reach the desk, before or after filing',
    );
    await expect(office.getByText(/80%/)).toBeVisible();
    await expect(office.getByText(/\+1(\.0)? point/)).toBeVisible();
  });

  test("The day 306 check lists each covenant's result and any waiver fee.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    // The covenants table is published with threshold, actual and status.
    await expect(office.getByRole('heading', { name: 'Covenants' })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Threshold' }),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Status' })).toBeVisible();
    test.fail(
      true,
      'gap: the table is a live covenant list, not the day 306 results sheet: no $250 waiver fee (WAIVER_REQUEST_FEE_CENTS), no +1 point step-up and no cure deadline (check day 306 + CURE_WINDOW_DAYS = day 313) are shown; LENDER-01 also makes the breach markers permanent across years',
    );
    await expect(office.getByText(/waiver fee/i)).toBeVisible();
    await expect(office.getByText(/step-up/i)).toBeVisible();
    await expect(office.getByText(/cure/i).first()).toBeVisible();
  });

  test('A pledged asset cannot be sold until the lien is released, and the path is clear.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    // The collateral ledger is where a lien would be published.
    await expect(office.getByRole('heading', { name: 'Collateral' })).toBeVisible();
    test.fail(
      true,
      "gap: the shelf publishes payoff/lien state per lot, but no sale outlet shows 'sale blocked - lien active' with the lien amount and a release path, so a blocked sale can look like a bug. The engine refuses a pledged sale as SALE_REQUIRES_LIEN_RELEASE with pay_off_lien / release_lien as the enabling tools, and LENDER-03 lets a lien be released while a term loan is still outstanding",
    );
    await expect(office.getByText(/sale blocked/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /release lien/i })).toBeVisible();
  });

  test('The guarantee quote shows both the fee and the rate discount with a break-even.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Credit line' })).toBeVisible();
    test.fail(
      true,
      'gap: guaranteePricingCents, the 150 bps fee (GUARANTEE_FEE_BPS) and the 200 bps discount (GUARANTEE_RATE_DISCOUNT_BPS x coverage) are never rendered as a quote or a decision',
    );
    await expect(office.getByText(/reduce your rate/i)).toBeVisible();
    await expect(office.getByText(/break-even/i)).toBeVisible();
  });

  test('Standing bands move on real events and are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Credit line' })).toBeVisible();
    test.fail(
      true,
      'gap: the standing band (STRONG / STABLE / WATCH / RESTRICTED) is not projected into LenderDeskView, so it never appears as a badge or an announced change; LENDER-05 adds that only RESTRICTED changes terms and a D rating reports STABLE',
    );
    await expect(
      office.getByText(/STRONG|STABLE|WATCH|RESTRICTED/).first(),
    ).toBeVisible();
  });

  test('Fees and spreads post once and survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Obligations' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no fee or spread line to post once and reconcile; the lender terms are not shown at all, so carry-over cannot be verified (package limit/spread keys are year-stamped, but lender_spread_step_up_pts persists until a clean check)',
    );
    await expect(office.getByText(/spread/i).first()).toBeVisible();
    await expect(office.getByText(/carried|carry-over/i).first()).toBeVisible();
  });

  test('Denial, returned payment and supplier hold each have a specific recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Portfolio' })).toBeVisible();
    test.fail(
      true,
      'gap: denial, returned payment and supplier hold are records only - no card explains the cause, the fee or the next valid move (record_credit_denial is ADVISORY_ONLY, a hold clears only by a paid reinstatement or a marker, and LENDER-07 lets a repeated returned payment post its fee each call)',
    );
    await expect(office.getByText(/denial/i).first()).toBeVisible();
    await expect(office.getByText(/supplier hold/i)).toBeVisible();
  });

  test("No raw tool name, package id or JSON appears on the desk; documents and covenants are named in the lender's words.", async ({
    page,
  }) => {
    await startFarm(page);
    await moneyDesk(page);
    test.fail(
      true,
      "gap: there is no package checklist where documents are named in the lender's words; the lender shelf prints raw lot ids in mono and covenants are listed by record id",
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /package checklist/i }),
    ).toBeVisible();
  });

  test('The filing preview shows complete terms and the incomplete terms side by side before the player files.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Credit line' })).toBeVisible();
    test.fail(
      true,
      'gap: no filing dialog exists; the two term cards (complete package versus 80% limit and +1.0 point spread) are never shown side by side, and the cash and collateral involved are not stated',
    );
    await expect(office.getByText(/complete package/i)).toBeVisible();
    await expect(office.getByText(/incomplete/i)).toBeVisible();
  });

  test('The filing receipt states the line limit and spread before → after, and remains on screen until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Credit line' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing receipt: the generic action dialog shows money lines only, not the line limit and spread before -> after, and nothing stays until dismissed',
    );
    await expect(office.getByText(/before\s*→\s*after/i)).toBeVisible();
  });

  test('The request-credit amount is bounded, defaulted to the shortfall and labelled in dollars.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByRole('heading', { name: 'Portfolio' })).toBeVisible();
    test.fail(
      true,
      'gap: the request-credit form is the generic tool form: the amount is not bounded (min 1, max the line cap, step 100), not defaulted to the cash shortfall and carries no live cash-after readout',
    );
    const amount = office.getByRole('spinbutton', { name: /amount/i });
    await expect(amount).toHaveAttribute('min', /\d+/);
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('A 360 px render of the desk has no horizontal overflow, and axe reports no serious or critical violations with the filing dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await moneyDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no filing dialog to open; only the Money desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /filing/i }),
    ).toBeVisible();
  });
});
