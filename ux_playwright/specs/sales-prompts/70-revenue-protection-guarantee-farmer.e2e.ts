import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Revenue protection guarantee - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Revenue Protection" card, a Season
 * Monitor with the two price lines, and a Harvest Settlement screen at year
 * end.
 *
 * Analysis (Partially supported): the engine already builds a
 * revenue-protection policy from the farm's own APH history, a coverage level,
 * a projected price and a calibrated subsidy, stores the harvest price for the
 * year-end indemnity, scopes the policy to a crop year and dedupes the
 * settlement, and the dashboard offers the enroll action plus a policy table
 * and drawer with APH and indemnity; but the guarantee is never shown as a
 * formula, the two prices are not shown together, the coverage ladder is not
 * compared, the premium is not split from the subsidy, and the settlement has
 * no receipt.
 *
 * Results (prompt_results/agent-sales-readiness-v2/revenue-protection-guarantee-farmer):
 * partially functional; findings 1 critical, 1 high, 4 medium, 6 low - F-70-01
 * pays the full guarantee for standing unharvested acres, F-70-02 prices the
 * indemnity from a static catalog harvest price with no projected-price floor,
 * F-70-03 bills the producer premium as gross, F-70-04 discards short APH
 * histories and F-70-06 lets an appeal bypass timeliness.
 */
const prompt = loadPrompt('sales-prompts/70-revenue-protection-guarantee-farmer.md');

/** Enrol one revenue-protection policy through the API. */
async function enrolPolicy(
  page: Page,
  args: Record<string, unknown>,
): Promise<Awaited<ReturnType<typeof submitTurn>>> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    return await submitTurn(page.request, sessionId, [
      { name: 'enroll_insurance', args },
    ]);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare coverage, enroll and understand the guarantee without JSON or tool names.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies', { exact: true })).toBeVisible();
    await expect(office.getByText('No policy records reported.')).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Revenue Protection card and no coverage-ladder comparison - the Money desk only lists policy records and the enroll action is a generic form',
    );
    await expect(office.getByText(/revenue protection/i)).toBeVisible();
  });

  test('The guarantee formula is shown with the current inputs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    // Engine authority (stage 2): the guarantee inputs come from the RMA
    // profile, not from the caller.
    const enrolled = await enrolPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 100,
    });
    expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
    const policy = enrolled.results[0]?.details as
      | {
          aph?: number;
          coverageLevel?: number;
          projectedPriceCents?: number;
        }
      | undefined;
    expect(policy?.aph ?? 0, 'an APH is published').toBeGreaterThan(0);
    expect(policy?.coverageLevel).toBe(0.75);
    expect(
      policy?.projectedPriceCents ?? 0,
      'a projected price is published',
    ).toBeGreaterThan(0);
    test.fail(
      true,
      'gap: aph x coverageLevel x projectedPriceCents is computed only in the engine and never printed - the drawer has no guarantee meter and no labelled formula rows; F-70-04 discards 1-3 years of real APH history',
    );
    await expect(office.getByText(/APH.*coverage.*price/i)).toBeVisible();
  });

  test('Projected and harvest prices are both visible and their effect is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: both prices live on the policy but are never paired - there is no Season Monitor with projected and harvest lines, no difference, and a missing harvest price is not written as "not published yet"',
    );
    await expect(office.getByText(/projected price/i)).toBeVisible();
    await expect(office.getByText(/harvest price/i)).toBeVisible();
    await expect(office.getByText(/not published yet/i)).toBeVisible();
  });

  test('The premium and subsidy are shown separately.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    const enrolled = await enrolPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 100,
    });
    expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
    const policy = enrolled.results[0]?.details as
      | { premiumCents?: number; subsidyPct?: number }
      | undefined;
    expect(policy?.premiumCents ?? 0, 'a premium is charged').toBeGreaterThan(0);
    expect(policy?.subsidyPct ?? 0, 'a subsidy share is published').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: premiumCents and subsidyPct are stored but subsidy is past the projection cut, and the policy table shows a single premium column; F-70-03 applies the subsidy a second time at billing',
    );
    await expect(office.getByText(/subsidy/i)).toBeVisible();
  });

  test('A price or APH typed in by the player has no effect on the guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    // Engine authority (stage 2): a caller price or APH is echoed as ignored.
    const enrolled = await enrolPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 100,
      aph: 999,
      projectedPriceCents: 999_999,
    });
    expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
    const policy = enrolled.results[0]?.details as
      | { aph?: number; ignoredArgs?: readonly string[] }
      | undefined;
    expect(policy?.ignoredArgs ?? [], 'the typed APH is ignored').toContain('aph');
    expect(
      policy?.ignoredArgs ?? [],
      'the typed price is ignored',
    ).toContain('projectedPriceCents');
    expect(policy?.aph, 'the guarantee keeps the engine APH').not.toBe(999);
    test.fail(
      true,
      'gap: the price and APH inputs are not shown read-only or labelled as engine values, so a typed value cannot be proven ignored; F-70-02 also lets the harvest price be a static catalog constant',
    );
    await expect(
      office.getByText(/read-only|from the market|from your harvest history/i),
    ).toBeVisible();
  });

  test('A duplicate or late claim pays nothing and shows the existing claim or deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Deadlines do have a home, even when empty.
    await expect(office.getByText('Obligations', { exact: true })).toBeVisible();
    await expect(office.getByText('Finance calendar', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: report_crop_loss is a raw tool outside the catalog, so no claim flow exists - a duplicate is only an ALREADY_FILED code after submit and no existing-claim card is shown; F-70-06 lets an appeal overturn a late-notice denial on procedure alone',
    );
    await expect(office.getByText(/already exists|after the deadline/i)).toBeVisible();
  });

  test('The year-end indemnity posts once and is visible in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the indemnity posts engine-side at year end with no receipt, guarantee-versus-revenue comparison or price/yield attribution - the journal has no single year-end indemnity line; F-70-01 can pay the full guarantee while the crop stays standing and F-70-02 shrinks the payout when the harvest price falls',
    );
    await expect(turns.getByText(/indemnity/i)).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the policy card or settlement; coverage levels are named by what they promise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no policy card or settlement screen, and the coverage input is a number between 0 and 1 with no named levels (65/75/80/85 are only disclosed by a server refusal)',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/coverage level/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: acres cap at the insured acres, and guarantee, premium and subsidy carry $ with the formula shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Money on the desk is already unit-labelled.
    for (const label of ['Cash', 'Debt', 'NAV', 'Operating line']) {
      await expect(office.getByText(label, { exact: true })).toBeVisible();
    }
    // Engine authority (stage 2): a zero-acre policy is a silent no-op but is
    // still accepted today (F-70-12).
    const zeroAcres = await enrolPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 0,
    });
    test.fail(
      true,
      'gap: insuredAcres is a plain number input with no cap shown, and no guarantee, premium or subsidy is published with $; F-70-12 accepts a zero-acre policy',
    );
    expect(zeroAcres.ok, 'a zero-acre enrollment is refused').toBe(false);
    expect(zeroAcres.code).toBe('VALIDATION_ERROR');
    await expect(office.getByText(/guarantee/i)).toBeVisible();
    await expect(office.getByText(/\$[\d,]+\.\d{2}/).first()).toBeVisible();
  });

  test('Current state sits beside the choice: the two prices and the current guarantee are visible while comparing coverage levels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage-level comparison showing the two prices and the current guarantee beside it',
    );
    await expect(office.getByText(/current guarantee/i)).toBeVisible();
    await expect(office.getByText(/projected/i)).toBeVisible();
  });

  test('Enrollment and settlement each end in an in-dialog receipt, and a "no claim" year explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt prints up to four *Cents result keys - there is no guarantee-versus-revenue receipt and no "no claim" explanation',
    );
    await expect(office.getByText(/no claim/i)).toBeVisible();
  });

  test('A 360 px render of the coverage table and settlement has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage table and no settlement screen - the policy table is empty on a fresh farm',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('table')).toBeVisible();
  });
});
