import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Co-op patronage and member equity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Co-op card; the patronage distribution
 * card; an equity passbook; a capital call notice; a co-op failure event card.
 *
 * Analysis (Partially supported): the co-op seam is real end to end
 * (patronage split, 15% NAV haircut, annual capital call, deferral cap, default
 * and failure write-down) and some of its numbers reach the dashboard, but
 * there is no co-op card, no distribution split, no equity passbook, no health
 * signal, and equity is rendered exactly like cash.
 *
 * Results (prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer):
 * functional with material defects; findings 0 high, 3 medium, 3 low - the
 * Night patronage distribution never has eligible bushels (C37-01), departure
 * leaves the membership record active for capital calls (C37-02) and defaulted
 * call debt is stranded across the year boundary (C37-03).
 */
const prompt = loadPrompt('sales-prompts/37-coop-patronage-farmer.md');

/** The farm office with the Money (Finance) desk open. */
async function moneyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The patronage split shows the cash half and equity half separately with their notes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: the Finance panel scrapes patronage as one cash total - the cash half and equity half are never split, and neither "taxable now" nor the haircut note appears',
    );
    await expect(office.getByText('Cash half - taxable now')).toBeVisible();
  });

  test('Equity is clearly labeled as not cash and shows its value after the haircut.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: retained equity renders as a plain money figure beside cash-like rows - it is never labelled "equity - not cash" and the 15% haircut value is never shown',
    );
    await expect(office.getByText('equity - not cash')).toBeVisible();
  });

  test('A capital call has a due date, amount and consequence before it is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: the call amount and due day are flat rows - no countdown, no consequence copy (missing it may forfeit equity) and no pay affordance sits beside them',
    );
    await expect(
      office.getByRole('region', { name: 'Capital call notice' }),
    ).toBeVisible();
  });

  test('Paying a call removes cash and updates the equity balance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pay-a-call control on the desk, so cash and the equity balance cannot be observed changing',
    );
    await expect(
      office.getByRole('region', { name: 'Capital call dialog' }),
    ).toBeVisible();
  });

  test('A co-op failure writes down equity and reduces net worth visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: there is no failure card, write-down line or before/after net worth - a failure writes equity to zero in the engine and the NAV drop is never explained',
    );
    await expect(office.getByText(/write-down/i)).toBeVisible();
  });

  test('The player can see co-op health before delivering or paying.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: no co-op health badge or financial-stress signal is projected before failure - the write-down arrives unannounced even though it follows the member\'s own prior default',
    );
    await expect(office.getByText('Co-op health')).toBeVisible();
  });

  test('Every posting appears in the passbook and the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: no passbook reads the coop_equity ledger - the journal gets one notice line, so a call, an allocation and a write-down cannot be told apart or reconciled',
    );
    await expect(
      office.getByRole('table', { name: 'Equity passbook' }),
    ).toBeVisible();
  });

  test('The result is inspectable from the co-op card.', async ({ page }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: there is no co-op card, so no patronage or capital-call result can be inspected from one',
    );
    await expect(
      office.getByRole('region', { name: 'Co-op card' }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or co-op id appears on the co-op card, distribution card or passbook; the co-op is named, and equity is labelled "equity - not cash" everywhere it appears.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: the co-op is never named and equity is not labelled "equity - not cash" anywhere - the glossary only says patronage is taxable',
    );
    await expect(office.getByText('equity - not cash').first()).toBeVisible();
  });

  test('The call amount is bounded by the unpaid balance, defaults to the full call, and shows the balance remaining after payment before Pay is enabled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: there is no call payment field, so no bound, default or remaining-balance preview exists and Pay cannot be gated',
    );
    await expect(office.getByText(/balance remaining/i)).toBeVisible();
  });

  test('The distribution review shows the cash half, the equity half at its net-worth value, and net worth before -> after before Collect.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: there is no distribution review - the cash half, the equity half at its net-worth value and net worth before → after are never shown before Collect',
    );
    await expect(
      office.getByRole('region', { name: 'Distribution review' }),
    ).toBeVisible();
  });

  test('Collecting or paying ends on an in-dialog receipt that reconciles to the preview, and the same posting cannot be collected twice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    test.fail(
      true,
      'gap: there is no collect or pay action, no receipt stage and no double-collect guard to observe',
    );
    await expect(office.getByRole('button', { name: 'Collect' })).toBeVisible();
  });

  test('A test names the haircut behaviour: the net-worth contribution of equity equals balance x published haircut, never the full balance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await moneyDesk(page);
    await expect(office.getByText('Co-op capital')).toBeVisible();
    // Engine authority (stage 3): one membership share is 100,000 c, and the
    // published 15% haircut values it at 85,000 c in net worth - never 100,000.
    const { sessionId } = await createSession(page.request);
    try {
      const joined = await submitTurn(page.request, sessionId, [
        { name: 'join_coop', args: { shares: 1 } },
      ]);
      expect(joined.ok, 'one membership share is bought').toBe(true);
      const readout = await submitTurn(page.request, sessionId, [
        {
          name: 'get_coop_equity',
          args: { equityCents: 999_999, haircutPct: 0.01 },
        },
      ]);
      expect(readout.ok).toBe(true);
      expect(
        readout.results[0]?.ignoredArgs,
        'caller equity and haircut are ignored',
      ).toEqual(['equityCents', 'haircutPct']);
      const details = readout.results[0]?.details ?? {};
      expect(details['equityCents']).toBe(100_000);
      expect(details['haircutPct']).toBe(0.15);
      expect(
        details['valueCents'],
        'equity counts at balance x (1 - haircut), not the full balance',
      ).toBe(Math.round(100_000 * (1 - 0.15)));
      expect(details['valueCents']).not.toBe(details['equityCents']);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no published haircut is shown and no line demonstrates balance × haircut versus the full balance - equity enters NAV at 85% in the engine, invisibly',
    );
    await expect(
      office.getByText(/counts at \d+% in net worth/i),
    ).toBeVisible();
  });
});
