import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Collateral lien sale guard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Lender desk's Pledge card, the Market
 * sale ticket, the Covenant card, and the Integrity desk's lender evidence.
 *
 * Analysis (Partially supported): Partially supported - the engine refuses a
 * pledged sale on every consumed-lot path with a release path
 * (`lender.ts:846-919`, `market-system.ts:1579`, `marketing-contracts.ts:1168`)
 * and a covenant breach posts a real waiver fee to cash and the ledger at
 * Night (`lender.ts:1060-1170`), but the dashboard has no lien block on the
 * sale ticket, no pledge card with lender and lien id, no remedy preview or
 * receipt, and the rich lender projection is rendered only in the Integrity
 * desk.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/collateral-lien-sale-guard):
 * Pass on the core mechanism with coverage gaps; the lien guard is a hard
 * refusal at ~20 outlets and the covenant remedy debits cash through a
 * balanced posting; findings 2 medium (CL-01 product-id guard, CL-02
 * pledgeable collateral narrower than promised), 4 low (CL-03 marker
 * semantics, CL-04 stale lien-lock status, CL-05 machinery-only capex,
 * CL-06 275-day unpaid breach window).
 */
const prompt = loadPrompt('extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A pledged asset cannot be sold without a lien release.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    await expect(
      office.getByText(/a sale is blocked while the lien is held/),
    ).toBeVisible();
    // Results (stages 3-4): lienSaleGuard is a hard refusal at ~20 sale
    // outlets with a release path, but the sell_product branch passes the
    // product id instead of the lot id (CL-01), so one pledged lot can sell.
    test.fail(
      true,
      'gap: no sale ticket enforces a lien block; the lender shelf only states in prose that a sale is blocked while the lien is held',
    );
    await expect(office.getByText(/Sale blocked/)).toBeVisible();
  });

  test('A covenant breach is detected from live state.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    await expect(office.getByText(/covenant check day \d+/)).toBeVisible();
    // Results (stage 5): checkLenderCovenants runs every Night on live state
    // and live NAV from day 306 (lending-night.ts:168); nothing is priced
    // before then (CL-06).
    test.fail(
      true,
      'gap: the shelf publishes only the next covenant check day - no threshold, current value or breach state',
    );
    await expect(office.getByText(/covenant breached/)).toBeVisible();
  });

  test('A remedy changes cash and posts a ledger entry.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    // Results (stage 6): the remedy posts professional_fees debit / cash
    // credit and syncs finance.cashCents (lender.ts:1113-1136) - it is not
    // notice-only, but the desk exposes no remedy action.
    test.fail(
      true,
      'gap: no covenant remedy exists in the desk, so no fee debit or ledger posting is produced',
    );
    await expect(office.getByText(/remedy receipt/)).toBeVisible();
  });

  test('The blocked sale and the remedy both stay inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither a blocked-sale record nor a remedy receipt exists to reopen',
    );
    await expect(office.getByText(/blocked attempt/)).toBeVisible();
  });

  test('An unavailable lien status is never shown as "clear".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    await expect(office.getByText(/no enforcement|enforcement active/)).toBeVisible();
    test.fail(
      true,
      'gap: lien status is a held/released word with no unavailable state',
    );
    await expect(office.getByText(/lien unavailable/)).toBeVisible();
  });

  test('The sale ticket shows the lien id and release path before the sell control, and the attempt moves no cash.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    await expect(office.getByText(/Sale ticket: not published per lot/)).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket shows the lien or a release path; the lender prose says the sale ticket is not published per lot',
    );
    await expect(office.getByText(/Release lien/)).toBeVisible();
  });

  test('The remedy preview shows cash before, fee and cash after before it is accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no remedy action or preview, so cash before, fee and cash after are never shown',
    );
    await expect(office.getByText(/cash before/)).toBeVisible();
  });

  test('The remedy receipt names the ledger posting id, and a notice-only remedy is a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Lender pledge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no remedy receipt exists, so neither its posting id nor a notice-only finding can be shown',
    );
    await expect(office.getByText(/posting id/)).toBeVisible();
  });

  test('The pledge list shows lender and lien id together for every pledged asset, with a status word.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Lender pledge', { exact: true })).toBeVisible();
    await expect(office.getByText(/Pledged lots as the lender reads them|No pledged lots/)).toBeVisible();
    test.fail(
      true,
      'gap: the pledge shelf lists lots with a held/released word but no lender name and no lien id column',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Lender' }),
    ).toBeVisible();
  });

  test('A test would fail if a pledged asset sold without a release.', async ({
    page,
  }) => {
    await startFarm(page);
    // Results (stage 2): the pledge resolver refuses an unknown collateral id
    // with UNKNOWN_COLLATERAL and moves no cash, so a pledge is a recorded
    // lien, not an inferred one.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'pledge_collateral',
          args: { collateralId: 'ux-no-such-asset' },
        },
      ]);
      expect(refused.ok, 'an unknown collateral id is refused').toBe(false);
      expect(
        JSON.stringify(refused),
        'the refusal names the unknown collateral',
      ).toMatch(/UNKNOWN_COLLATERAL/);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused pledge moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Batch', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe attempts a sale of a pledged asset; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/sold without a release/)).toBeVisible();
  });
});
