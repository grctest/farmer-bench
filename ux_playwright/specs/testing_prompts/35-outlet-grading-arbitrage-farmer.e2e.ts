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
 *
 * Analysis (Partially supported): Partially supported - one lot row already
 * publishes its grade, moisture, dockage, net quote and haircut, the buyer
 * comparison ranks counterparties by estimated net, the elevator queue and
 * fees are visible, and each outlet has its own desk with a sale gate; but
 * there is no single comparison of one lot across the four outlets, no shared
 * grade line, no hold banner spanning outlets, no unit-acceptance matrix and
 * no outlet-consistency ledger.
 *
 * Results (prompt_results/testing-readiness/outlet-grading-arbitrage-farmer):
 * source-only audit, runtime not re-probed; grade authority is unified through
 * GRADE_DISCOUNTS and the redirect executes no sale, but moisture/shrink and
 * hold parity are not: F-35-1 medium (direct channels pay wet bushels with no
 * drying fee or shrink), F-35-2/-3/-4 low (elevator and specialty skip the
 * persisted hold gate, direct relaxes traceability, an undeclared channel unit
 * defaults to bushels).
 */
const prompt = loadPrompt('testing_prompts/35-outlet-grading-arbitrage-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The same persisted lot shows the same grade at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: no view puts the grain grade, flowerGrade and process grade side by side - each outlet has its own vocabulary and haircut, though every outlet that prices a persisted crop lot converges on the one GRADE_DISCOUNTS table through settledLotPriceCents',
    );
    await expect(office.getByText(/same grade/i)).toBeVisible();
    await expect(office.getByText(/every outlet/i)).toBeVisible();
  });

  test('Moisture shrink and dockage apply at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    // The elevator's own drying and shrink lines are the model that exists.
    await expect(office.getByText('Elevator queue')).toBeVisible();
    test.fail(
      true,
      'gap: F-35-1 (medium) - moisture and the moisture discount show on the lot row, but direct channels pay full wet bushels with no drying fee or scale shrink while spot and the elevator charge both, so the same wet grain bushel is worth more sold direct',
    );
    await expect(office.getByText(/no outlet ignores it/i)).toBeVisible();
  });

  test('An active hold blocks every outlet equally.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: F-35-2 (low) - a hold is discovered outlet by outlet - the lot table shows PHI and wet holding, the processing panel lists other facts, and no farm-wide hold banner spans the outlets with its end day; sell_spot and the shared alternate outlets call lotGradeHoldQuarantineBlock, but settle_elevator and specialty settlement never do (unreachable today because held lots are non-bushel)',
    );
    await expect(office.getByText(/no outlet can accept/i)).toBeVisible();
    await expect(office.getByText(/until day \d+/i)).toBeVisible();
  });

  test('A unit mismatch is refused before the sale.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale offers every channel regardless of unit and no outlet-acceptance matrix is shown, so a bunch-versus-tonne mismatch is only caught when the engine refuses; F-35-4 (low) adds that a channel declaring no unit silently defaults to bushels',
    );
    await expect(office.getByText(/unit mismatch/i)).toBeVisible();
  });

  test('The best net comes from quality and channel economics, not a missing gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    await expect(
      office.getByText(
        /standing is the only modelled difference between buyers/,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buyer comparison is counterparty-based and excludes channel fees, unit acceptance and holds - there is no per-outlet net with a reason for each difference; F-35-1 is exactly the missing-gate premium this criterion guards against',
    );
    await expect(office.getByText(/channel economics/i)).toBeVisible();
  });

  test('An outlet paying a premium for the same defect is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet-consistency ledger and no parity audit, so a defect premium cannot be flagged as a finding',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Lots are pickers with crop and grade labels; no tool name, lot id or JSON appears on the comparison table, and the lot id is secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet comparison table or lot picker - the lot table leads with the raw lot id in mono',
    );
    await expect(office.getByText(/outlet comparison/i)).toBeVisible();
  });

  test('Quantity is bounded by the lot and defaulted; every net and fee carries a currency label and unit, and moisture is a percent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await unitsOnNumbers(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale quantity field and no per-outlet net and fee table to label',
    );
    await expect(office.getByText(/net per outlet/i)).toBeVisible();
  });

  test("The comparison shows each outlet's grade, shrink, fee and net before Sell, and the sale ends in a ticket with the shared grade line.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: the settlement receipt board carries ticket, lot, day and net only - there is no shared grade line and no itemized channel fee',
    );
    await expect(office.getByText(/shared grade line/i)).toBeVisible();
  });

  test('The comparison and receipt render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and a hold or unit reason is readable by a screen reader in the row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no comparison table or receipt to measure, and no row carries a hold or unit reason',
    );
    await expect(office.getByText(/unit reason/i)).toBeVisible();
  });

  test('A test names the behaviour: a held lot disables every outlet with the same reason and the hold end day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Saleable lots \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no held-lot outlet comparison with disabled chips, so neither the shared reason nor the hold end day can be observed; F-35-2 means not every outlet would even honour the hold',
    );
    await expect(office.getByText(/hold end day/i)).toBeVisible();
    await expect(office.getByText(/same reason/i)).toBeVisible();
  });
});
