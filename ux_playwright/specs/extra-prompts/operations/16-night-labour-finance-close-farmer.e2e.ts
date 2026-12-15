import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Night-labour-finance-close farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Night Close panel - a fixed checklist
 * (Delegation review, Worker performance, Finance close, Payroll), a
 * delegation inbox with critical badges, a payroll preview, and the final
 * ledger for the night.
 *
 * Analysis (Partially supported): the Day Recap renders a four-row Night Close
 * checklist in the engine's fixed order with a blocked delegation row, the
 * People desk has a delegation board with critical badges and approve/reject,
 * and the settled day ledger is shown, but there is no payroll preview
 * labelled an estimate with its inputs, no "Close night - 2 reviews needed"
 * control, no fail-closed receipt with a jump, and no score reason per ledger
 * line.
 */
const prompt = loadPrompt('extra-prompts/operations/16-night-labour-finance-close-farmer.md');

/** Run one full day through the Sleep dialog and land on the Day recap. */
async function nextMorning(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await expect(sleep).toBeVisible();
  await sleep.getByRole('button', { name: 'Next morning' }).click();
  await expect(
    page.getByRole('dialog', { name: /Day \d+ recap/ }),
  ).toBeVisible();
}

/** Open the Day recap and return it. */
async function recap(page: Page) {
  await startFarm(page);
  await nextMorning(page);
  const dialog = page.getByRole('dialog', { name: /Day \d+ recap/ });
  await expect(dialog.getByText('Night close · fixed order')).toBeVisible();
  return dialog;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The night close displays and follows its fixed order: delegation, performance, finance, payroll.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    const rows = dialog.locator('ol li');
    await expect(rows.nth(0)).toContainText('Delegation review');
    await expect(rows.nth(1)).toContainText('Worker performance');
    await expect(rows.nth(2)).toContainText('Finance close');
    await expect(rows.nth(3)).toContainText('Payroll');
    await expect(
      dialog.getByText(/cannot be reordered from the UI/),
    ).toBeVisible();
  });

  test('Unreviewed critical delegation blocks payroll and scoring rather than changing them.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    test.fail(
      true,
      'gap: the delegation row can read blocked, but the Payroll row stays "not published" and no scoring line is withheld; the block is not reflected on payroll or score',
    );
    const payroll = dialog.getByRole('listitem').filter({ hasText: 'Payroll' });
    await expect(payroll.getByText('blocked')).toBeVisible();
  });

  test('Payroll consumes reviewed delegation outputs and settles once per night.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    test.fail(
      true,
      'gap: the Payroll row only says a payroll preview is not published; no settled payroll line names the reviewed delegation it consumed',
    );
    await expect(dialog.getByText(/settled from reviewed/i)).toBeVisible();
  });

  test('Reordering the pass order cannot change the result, and the UI does not offer a reorder.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    await expect(
      dialog.getByText(/runs labour, then performance, then finance/),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: /reorder|move (up|down)/i }),
    ).toHaveCount(0);
  });

  test('Estimates are labeled until the ledger posts, and every score change has a reason.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    test.fail(
      true,
      'gap: the recap has no payroll preview labelled an estimate and no per-line score reason; only a settled net amount is printed',
    );
    await expect(dialog.getByText(/estimate/i).first()).toBeVisible();
    await expect(dialog.getByText(/score .*because|reason:/i).first()).toBeVisible();
  });

  test('No raw step name, pass id or JSON appears on a player surface; the steps read "Delegation review, Worker performance, Finance close, Payroll" and the order note says they are fixed.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    await expect(dialog.getByText('Delegation review')).toBeVisible();
    test.fail(
      true,
      'gap: the Night close rows print raw tool names (get_worker_performance, pay_payroll) in code chips on the player surface',
    );
    await expect(dialog.getByText('get_worker_performance')).toHaveCount(0);
    await expect(dialog.getByText('pay_payroll')).toHaveCount(0);
  });

  test('Money lines carry a currency unit and tabular figures, and the payroll preview is labelled an estimate with its inputs.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    // The settled day result already prints money with its currency unit.
    await expect(dialog.getByText(/\$[\d,]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: payroll has no preview at all - no estimate label and no list of the inputs it depends on; only finance-close money lines are shown',
    );
    await expect(dialog.getByText(/Payroll preview/i)).toBeVisible();
    await expect(dialog.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The blocked close is a fail-closed receipt (nothing settled, N reviews needed, jump to first) rather than a disabled button with no reason.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    test.fail(
      true,
      'gap: when delegation is blocked the recap says "Nothing was settled for Delegation review", but it gives no review count, no jump to the first item, and the payroll row is not blocked',
    );
    await expect(dialog.getByText(/\d+ reviews? needed/i)).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: /Review the first|Jump to/i }),
    ).toBeVisible();
  });

  test('A test names the fail-closed behaviour: with an unreviewed critical delegation, no payroll line posts and the night stays open.', async ({
    page,
  }) => {
    const dialog = await recap(page);
    test.fail(
      true,
      'gap: the recap shows the delegation block but the finance-close row still reports the day as done, and there is no payroll posted-line receipt to prove nothing settled',
    );
    await expect(dialog.getByText(/No payroll line was posted/)).toBeVisible();
  });
});
