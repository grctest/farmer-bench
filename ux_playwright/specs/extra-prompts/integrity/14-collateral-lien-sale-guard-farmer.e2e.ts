import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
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
