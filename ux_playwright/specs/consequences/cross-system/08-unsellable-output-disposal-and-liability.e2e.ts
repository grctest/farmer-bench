import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Unsellable output disposal and liability - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Disposal desk, the food-safety card, the
 * waste and dead-stock card, the donation counter, the insurance card and the
 * Settlement desk.
 *
 * Analysis (Partially supported): the Manure hub's waste board already tracks
 * duties, notices, posted fines and the pollution rider, and the Finance desk
 * has a guided insurance-claim wizard; but there is no Disposal desk or
 * disposal decision, no unsound-lot card, no donation counter and no liability
 * card that links an obligation to its source, and the disposal projection is
 * still a generic engine slice.
 *
 * Results (prompt_results/consequences/cross-system/08-unsellable-output-disposal-and-liability):
 * gates 10/10 pass; findings 2 medium (F08-01, F08-02), 2 low (F08-03, F08-04).
 */
const prompt = loadPrompt('consequences/cross-system/08-unsellable-output-disposal-and-liability.md');

/** The Farm Office, whose tab set should include the Disposal desk. */
async function office(page: Page) {
  await startFarm(page);
  await openOffice(page);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Manure desk, where the waste duties, notices and rider live. */
async function manure(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Manure');
  const desk = page.getByRole('dialog', { name: 'Farm office' });
  await expect(desk.getByText('Waste duties', { exact: true })).toBeVisible();
  return desk;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Donation, neighbour sale, feed and processing refuse an unsound lot with the same reason.', async ({
    page,
  }) => {
    const desk = await office(page);
    await expect(
      desk.getByRole('button', { name: 'Disposal', exact: true }),
      'the Disposal desk is not among the office tabs',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no Disposal desk and no unsound-lot card, so no outlet list shows the same unsound refusal at donation, neighbour sale, feed and processing - gate 8 confirms the engine refuses a condemned animal and a contaminated egg lot at every outlet, and donation disposes a refused lot at cost',
    );
    await expect(desk.getByText(/unsound/i)).toBeVisible();
  });

  test('Disposal is once-only and never creates sale value or NAV credit.', async ({
    page,
  }) => {
    const desk = await manure(page);
    test.fail(
      true,
      'gap: no disposal action or receipt exists to show a once-only removal with no sale value - the disposal slice is a generic engine card; verification confirms every disposal posting is a losses/fines/expense debit, never income',
    );
    await expect(desk.getByText(/no sale value/i)).toBeVisible();
    await expect(desk.getByText(/2,500/).first()).toBeVisible();
  });

  test('Waste duty and fines accrue under their published caps and post once per event.', async ({
    page,
  }) => {
    const desk = await manure(page);
    test.fail(
      true,
      'gap: the waste board states "Interval, last done, cost and penalty: not published for this duty", so no accrual against a cap or once-per-event posting is shown - F08-02 also shows spill liability posting once per spill per crop year instead of per tick',
    );
    await expect(desk.getByText(/waste duty/i)).toBeVisible();
    await expect(desk.getByText(/cap remaining/i)).toBeVisible();
  });

  test('An insurance claim shows its notice window, cap and deductible before it is assumed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const desk = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      desk.getByRole('button', { name: 'Guided claim' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard shows coverage, deductible and a premium but never the notice window, coinsurance, cap or the claim state after filing',
    );
    await desk.getByRole('button', { name: 'Guided claim' }).click();
    await expect(desk.getByText(/notice window/i)).toBeVisible();
  });

  test('Unsound grades, holds, claim keys and liabilities survive the year boundary.', async ({
    page,
  }) => {
    const desk = await office(page);
    test.fail(
      true,
      'gap: nothing carries an unsound grade, hold, claim key or liability across the year boundary - desks.carryover is an unknown blob; gate 5 confirms the stamps themselves persist',
    );
    await expect(desk.getByText(/claim key/i)).toBeVisible();
  });

  test('Disposal methods are pickers with fee, duration and remaining liability on each row; no raw method or posting id appears.', async ({
    page,
  }) => {
    const desk = await office(page);
    test.fail(
      true,
      'gap: no disposal method picker shows a fee, duration or remaining liability per row - the method is a plain form input on collect_waste',
    );
    await expect(
      desk.getByRole('combobox', { name: /method/i }),
    ).toBeVisible();
  });

  test('The insurance claim shows notice window, coinsurance, deductible and cap before it is assumed, and the receipt shows the payout actually posted.', async ({
    page,
  }) => {
    const desk = await office(page);
    test.fail(
      true,
      'gap: no insurance claim dialog previews coinsurance or cap, and no receipt repeats the posted payout',
    );
    await expect(desk.getByText(/coinsurance/i)).toBeVisible();
    await expect(desk.getByText(/payout/i).first()).toBeVisible();
  });

  test('The payment amount is bounded to the outstanding obligation and defaults to the full balance.', async ({
    page,
  }) => {
    const desk = await office(page);
    test.fail(
      true,
      'gap: no obligation payment field is bounded to the outstanding balance - obligations are unlinked deadline rows',
    );
    await expect(desk.getByText(/outstanding balance/i)).toBeVisible();
  });

  test('The disposal card and claim dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await manure(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A refused donation keeps the lot selected with the lawful next step and the same refusal code as the cash buyer.', async ({
    page,
  }) => {
    const desk = await office(page);
    test.fail(
      true,
      'gap: no donation counter keeps a refused lot selected with the same code as the cash buyer - the food bank is a static neighbour line; the engine already disposes a refused donation at the posted cost instead of gifting it',
    );
    await expect(desk.getByText(/donation/i)).toBeVisible();
    await expect(desk.getByText(/refusal code|same code/i).first()).toBeVisible();
  });
});
