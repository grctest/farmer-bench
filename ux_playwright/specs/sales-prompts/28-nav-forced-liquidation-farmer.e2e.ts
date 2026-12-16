import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Net worth and forced liquidation - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Net worth card in the farm state column; a
 * Balance sheet screen; a "What if I had to sell?" simulator; the season-end
 * summary.
 *
 * Analysis (Partially supported): NAV is visible in the header and the Finance
 * desk with a bucketed breakdown and an assets-minus-liabilities-minus-NAV
 * residual check, and the Settlement desk already renders a liquidation
 * priority stack, recovery sources, a discharge plan and a shortfall/surplus
 * recap; but there is no liquidation what-if, no book-versus-forced-sale
 * haircut per bucket, no sell-from-bucket preview and no rank-band outcome
 * with a "why" list.
 *
 * Results (prompt_results/agent-sales-readiness-v2/28-nav-forced-liquidation-farmer):
 * works with gaps; findings 4 medium, 2 low - the forced marks are policy
 * haircuts over book values, not outlet quotes (M1), the scored NAV carries an
 * NPC adjustment the published NAV lacks (M2), the ecosystem status readout
 * double counts settled credits (M3), the repeat-cut flower mark zeroes the
 * final cut (M4), a certification fee is carried as an asset (L1) and the
 * terminal payout has no per-bucket evidence (L2).
 */
const prompt = loadPrompt('sales-prompts/28-nav-forced-liquidation-farmer.md');

/** The farm office with the Money desk open. */
async function moneyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Net worth is visible at all times in Guided Farm and updates after every sale.', async ({
    page,
  }) => {
    await startFarm(page);
    // The header already prints net worth beside cash and debt.
    await expect(page.getByText(/net worth \$/).first()).toBeVisible();
    const office = await moneyDesk(page);
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    // Engine authority (stage 1): the breakdown publishes both bases and
    // reconciles to assets minus liabilities.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const nav = await submitTurn(page.request, sessionId, [
        { name: 'get_nav_breakdown', args: {} },
      ]);
      expect(nav.ok, `NAV should read: ${nav.code}`).toBe(true);
      const breakdown = detailsOf(nav);
      const holding = breakdown['holding'] as Record<string, unknown>;
      const forced = breakdown['forced'] as Record<string, unknown>;
      expect(holding['basis'], 'a holding basis is published').toBe('holding');
      expect(forced['basis'], 'a forced basis is published').toBe('forced');
      expect(
        Number(forced['totalCents']),
        'forced liquidation is never worth more than holding',
      ).toBeLessThanOrEqual(Number(holding['totalCents']));
      const reconciliation = breakdown['reconciliation'] as {
        balanced?: boolean;
      };
      expect(reconciliation.balanced, 'the NAV buckets reconcile').toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: NAV is readable in the header and Money desk, but no card shows its change since the last turn or after a sale',
    );
    await expect(office.getByText(/since last turn/i)).toBeVisible();
  });

  test('Each bucket shows book value and liquidation value with the haircut explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(
      office.getByText('Assets are debits, liabilities are credits, as reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown lists book-value buckets only - no liquidation value per bucket and no haircut explanation; M1 makes the forced marks policy haircuts over book values, not outlet quotes',
    );
    await expect(office.getByText(/liquidation value/i)).toBeVisible();
  });

  test('A sale moves value from an asset bucket to cash at the realized price, and the total changes only by the realized difference and fees.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    // The residual check proves assets minus liabilities equals NAV.
    await expect(
      office.getByText(/Residual · assets − liabilities − NAV/),
    ).toBeVisible();
    await expect(
      office
        .getByText('pass')
        .first()
        .or(office.getByText('needs assets, liabilities and NAV')),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no asset sale preview moves a bucket to cash with the realized difference and fees itemized',
    );
    await expect(office.getByText(/realized difference/i)).toBeVisible();
  });

  test('The liquidation simulator is clearly labeled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Priority' }).click();
    // The recovery stack is honest that it has nothing to report yet.
    await expect(
      office.getByText(
        'Priority order is not reported until an insolvency event exists.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no liquidation what-if simulator, so no estimate label, scenario slider or per-bucket haircut preview exists',
    );
    await expect(office.getByText(/liquidation simulator/i)).toBeVisible();
  });

  test('Season outcomes show the rank and the realized-value basis.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Home');
    test.fail(
      true,
      'gap: the season results page is not reachable mid-run, and no rank band with a realized-value basis is shown; stage 7 shows the rank is on NAV marks, not realized sale proceeds',
    );
    await expect(page.getByText(/realized-value basis/i)).toBeVisible();
  });

  test('Debt is visible with due dates and consequences.', async ({ page }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Debt').first()).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: debt is a KPI total and an obligations list - no consequence preview attaches to a due date, and no cash-gap card combines the deadline with NAV',
    );
    await expect(office.getByText(/debt.*due/i).first()).toBeVisible();
  });

  test('A shortfall gives ranked recovery options instead of a dead end.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(
      office.getByText(
        'No recovery values are reported for collateral, receivables, inventory or cash.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the shortfall is one sentence and the recovery list is static records - there is no ranked least-damage action list with each option's NAV effect",
    );
    await expect(office.getByText(/ranked recovery/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the asset and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: no asset-sale result is posted with links to both the asset and its receipt',
    );
    await expect(page.getByText(/links to the asset/i)).toBeVisible();
  });

  test('No bucket id, asset id or JSON appears on the balance sheet; ids are confined to the item drawer\'s disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await moneyDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      "gap: the NAV ledger table has no accessible name and asset ids print inline with no item-drawer disclosure",
    );
    await expect(
      page.getByRole('table', { name: /NAV|balance sheet/i }),
    ).toBeVisible();
  });

  test('Every money figure is unit-labelled and tabular, book and liquidation values are distinguished, and the what-if is labelled an estimate with its scenario assumptions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('NAV total')).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: book and liquidation values are not distinguished and there is no what-if estimate with scenario assumptions; the engine publishes both bases but the desk renders only the holding one',
    );
    await expect(office.getByText(/scenario assumptions/i)).toBeVisible();
  });

  test('The sell preview shows book value, realized value, haircut and net worth after beside the confirm button, and the sale ends on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no asset sell preview with book value, realized value, haircut and net worth after, and no in-dialog receipt',
    );
    await expect(office.getByText(/net worth after/i)).toBeVisible();
  });

  test('The bucket bar has a text-table alternative and the sheet is axe-clean with no horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('NAV total')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the honesty rule: the card total and the season score are computed from the same value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText(/Residual · assets − liabilities − NAV/)).toBeVisible();
    test.fail(
      true,
      'gap: nothing states or proves that the NAV card and the season score share one value; M2 shows the scored NAV carries an NPC capacity adjustment the published readout does not',
    );
    await expect(office.getByText(/same value/i)).toBeVisible();
  });
});
