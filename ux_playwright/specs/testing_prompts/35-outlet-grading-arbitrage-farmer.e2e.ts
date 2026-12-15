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
 * Outlet-grading-arbitrage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's Sell flow, the lot card,
 * the outlet comparison table, the hold banner and the sale receipt.
 */
const prompt = loadPrompt('testing_prompts/35-outlet-grading-arbitrage-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The same persisted lot shows the same grade at every outlet.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no outlet comparison table showing one shared grade line across elevator, direct, florist and processing',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/same grade/i)).toBeVisible();
    await expect(office.getByText(/every outlet/i)).toBeVisible();
  });

  test('Moisture shrink and dockage apply at every outlet.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Market desk has no per-outlet comparison of moisture shrink and dockage',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no outlet ignores it/i)).toBeVisible();
    await expect(office.getByText(/shrink/i)).toBeVisible();
  });

  test('An active hold blocks every outlet equally.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no hold banner spanning all four outlet chips with the hold end day',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no outlet can accept/i)).toBeVisible();
    await expect(office.getByText(/until day \d+/i)).toBeVisible();
  });

  test('A unit mismatch is refused before the sale.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no outlet comparison with unit acceptance, so a bunch-versus-tonne mismatch is never refused',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/unit mismatch/i)).toBeVisible();
  });

  test('The best net comes from quality and channel economics, not a missing gate.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no per-outlet net comparison with reasons, so the best net cannot be attributed to channel economics',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/channel economics/i)).toBeVisible();
  });

  test('An outlet paying a premium for the same defect is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no parity audit flagging an outlet that pays a defect premium as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Lots are pickers with crop and grade labels; no tool name, lot id or JSON appears on the comparison table, and the lot id is secondary text.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no outlet comparison table or lot picker to check',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/outlet comparison/i)).toBeVisible();
  });

  test('Quantity is bounded by the lot and defaulted; every net and fee carries a currency label and unit, and moisture is a percent.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale quantity field or per-outlet net and fee table to label',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await unitsOnNumbers(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/net per outlet/i)).toBeVisible();
  });

  test("The comparison shows each outlet's grade, shrink, fee and net before Sell, and the sale ends in a ticket with the shared grade line.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no comparison preview and no sale ticket with a shared grade line',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/shared grade line/i)).toBeVisible();
  });

  test('The comparison and receipt render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and a hold or unit reason is readable by a screen reader in the row.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no comparison table or receipt to measure, and no row carries a hold or unit reason',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/unit reason/i)).toBeVisible();
  });

  test('A test names the behaviour: a held lot disables every outlet with the same reason and the hold end day.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no held lot and no outlet chips exist, so the shared disable reason and hold end day cannot be observed',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hold end day/i)).toBeVisible();
    await expect(office.getByText(/same reason/i)).toBeVisible();
  });
});
