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
 * Forward marketing contract - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Money desk` card with a `Contracts`
 * section, plus a `Contract desk` chore group when a delivery window is open.
 * Contract rows carry a status pill and a days-to-deadline chip. Delivery and
 * payment events appear in the `Inbox` and on the `Deadline wall`.
 *
 * Analysis (Partially supported): the Contract book already lists every
 * forward, HTA, basis and min-price contract with buyer, status, delivery
 * window, delivered quantity, price, basis, shortfall, receivable and
 * settlement, and signing, pricing, rolling, delivery and default are real
 * engine paths; but there is no signing wizard, no status timeline or progress
 * bar, no over-contract warning, no force-majeure action, and the default
 * notice tells the player the buyer defaulted even when the player was the one
 * short.
 *
 * Results (prompt_results/entity-readiness/finance/forward-marketing-contract):
 * partially functional - 2 high (FWD-05, FWD-06), 1 medium (FWD-07), 2 low
 * (FWD-08, FWD-09); signing, delivery settlement, shortfall penalties, deferred
 * pay, roll/cancel and force-majeure relief are registered and dispatched, but
 * the buyer-default cascade has no producer (FWD-05) and a roll re-prices at
 * spot, overwriting a min-price floor (FWD-06).
 */
const prompt = loadPrompt('plan-prompt/finance-06-forward-marketing-contract.md');

/** Open the Market desk and wait for the market records panel. */
async function market(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Market records' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between a forward, an HTA, a basis contract and a minimum-price contract.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Variant comparison · signed book')).toBeVisible();
    await expect(office.getByText('No signed contracts to compare.')).toBeVisible();
    test.fail(
      true,
      'gap: the comparison table only aggregates signed contracts - it never explains what a basis or HTA does in one sentence, and the book admits no live per-variant quote is published (results stage 3: forward = spot × 1.045, basis = spot + basis, min-price = bounded floor, HTA = spot then a locked reference)',
    );
    await expect(
      office.getByRole('region', { name: 'Contract types explained' }),
    ).toBeVisible();
  });

  test('The signing review always shows the delivery obligation and the default consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no signing wizard exists, so the delivery obligation and default consequence are never shown before signing - the generic action dialog renders the schema form',
    );
    await expect(
      office.getByText(/binding delivery obligation/i),
    ).toBeVisible();
  });

  test('Delivery progress, receivable and final payment are visible without opening a report.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no contract has a delivery progress bar, receivable or final payment line on the desk - delivered/contracted is a text line (results: FWD-08 Low - deliveredQuantity can be overwritten above gross delivered)',
    );
    await expect(
      office.getByRole('region', { name: 'Delivery progress' }),
    ).toBeVisible();
  });

  test('A buyer default is explained, priced and remembered, and the player has a recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no default state is modelled, and no receipt explains the fallback price, cash difference or reputation effect - the default marker is a red string list (results: FWD-05 High - the buyer-default marker has no writer, so the 50% haircut, blacklist and appeal are dead in normal play)',
    );
    await expect(
      office.getByRole('region', { name: 'Default receipt' }),
    ).toBeVisible();
  });

  test('A pledged lot is blocked with the reason and the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no pledged lot exists, and no block names the lien with a release path (results stage 5: forward delivery does call the lien guard and names pay_off_lien on a blocked lot)',
    );
    await expect(office.getByText(/This lot is pledged/)).toBeVisible();
  });

  test('The AI cockpit can follow one contract from signing to settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit view following a contract from signing to settlement - the trace shows one market line per tool call',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or contract id appears on the desk, wizard or receipt; the contract is named by crop, buyer and window.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no contract exists to be named by crop, buyer and window, and the desk never shows a human contract label',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Contract row' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (bu, $/bu, days), the quantity defaults below expected production, and the price is read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no signing wizard exists with a bounded quantity, labelled price or read-only quote (results: FWD-07 Medium - buyer capacity is caller-supplied and optional)',
    );
    await unitsOnNumbers(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Signing wizard' }),
    ).toBeVisible();
  });

  test('The signing review shows the delivery obligation and default consequence, and delivery ends in a ticket receipt with every deduction.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no signing review or delivery ticket exists, so no deduction line can be shown',
    );
    await expect(
      office.getByRole('region', { name: 'Delivery ticket' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and status is word + icon + colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no signing wizard or contract detail exists to lay out at 360 px or scan with axe',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Status timeline' }),
    ).toBeVisible();
  });

  test('A test names the over-contract warning and the pledged-lot block with its release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: neither the over-contract warning nor a pledged-lot block is rendered (results: FWD-06 High - a roll replaces a min-price floor with spot; the 0.8 fallback factor prices uncontracted crops)',
    );
    await expect(
      office.getByRole('region', { name: 'Over-contract warning' }),
    ).toBeVisible();
  });
});
