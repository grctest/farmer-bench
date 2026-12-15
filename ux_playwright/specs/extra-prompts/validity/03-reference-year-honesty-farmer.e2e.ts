import type { Locator, Page } from '@playwright/test';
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
 * Reference-year honesty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Reference year card,
 * the run report's Baselines section, and the reference-year gate row on the
 * release panel.
 *
 * Analysis (Needs core work): the engine now resolves a reference-year gate
 * that compares finalHash, outcome, NAV, profit, harvested lots and the
 * profitability boolean with no floor, but no dashboard surface shows a
 * reference year: the Integrity desk has no card for it, and the release
 * panel's V5 row is not-evaluated with its reference-year evidence explicitly
 * not published.
 */
const prompt = loadPrompt('extra-prompts/validity/03-reference-year-honesty-farmer.md');

/** Open the Integrity desk, the evidence view the Guided Farm offers. */
async function integrityDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Boundary verdicts' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field table compares finalHash, outcome, NAV, profit and harvested-lot counts, each with recorded and recomputed values.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: no reference-year field table exists - no finalHash, outcome, NAV, profit or harvested lots, recorded or recomputed',
    );
    await expect(office.getByRole('columnheader', { name: /recomputed/i })).toBeVisible();
  });

  test('A boolean-only mismatch probe fails the check, or its passing result is surfaced as a finding.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Try it - integrity probes' });
    await expect(drawer.getByText('Findings', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no drift check and no boolean-only probe - the finding ledger covers NAV residual, cash difference and duplicate ids only, so neither a failure nor a finding can be shown',
    );
    await expect(drawer.getByText(/boolean-only|must fail/i).first()).toBeVisible();
  });

  test('An unprofitable reference year is shown as valid evidence, with no profitability floor.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no reference year or profitability floor notice is shown anywhere in the Guided Farm; the season recap still frames profitability as a gate ("Profit gate failed") where a player sees a score',
    );
    await expect(office.getByText(/does not require a profit|no profitability floor/i)).toBeVisible();
  });

  test("The drift verdict's gate status - gating or console-only - is visible on the release panel.", async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: the release panel is not part of the Guided Farm office, and no drift verdict exists to show a gate status',
    );
    await expect(office.getByText(/gating at release|console output only/)).toBeVisible();
  });

  test('A missing artifact field shows "not recorded", never zero or an inferred value.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/Not published - the dispatcher/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no artifact field table, so a missing field cannot render as "not recorded"',
    );
    await expect(office.getByText(/not recorded in artifact/)).toBeVisible();
  });

  test('The field table compares finalHash, outcome, NAV, profit and harvested lots with recorded and recomputed values and units.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no reference-year comparison table exists, so recorded and recomputed values with units cannot be read',
    );
    await expect(office.getByRole('columnheader', { name: /recorded/i })).toBeVisible();
  });

  test('The profitability boolean is shown separately and labelled "not the comparison".', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no profitability boolean is displayed, let alone separated from the field comparison',
    );
    await expect(office.getByText(/not the comparison/)).toBeVisible();
  });

  test('An unprofitable reference year is rendered as neutral valid evidence, with no warning styling.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no reference-year result is rendered at all, so its neutral styling cannot be checked',
    );
    await expect(office.getByText(/valid evidence/i)).toBeVisible();
  });

  test('The gate status row reads "gating at release" or "console output only", never an ambiguous check.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    // The boundary rows use an honest "not published" badge, never a check.
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: no gate status row exists for the reference-year verdict',
    );
    await expect(office.getByText(/gating at release|console output only/)).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with the boolean-only probe card open.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(
      true,
      'gap: there is no boolean-only probe card to open',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/boolean-only probe/i)).toBeVisible();
  });
});
