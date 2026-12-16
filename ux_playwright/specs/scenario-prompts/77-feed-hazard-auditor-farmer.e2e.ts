import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Feed-hazard auditor farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Feed-safety board;
 * the active-lot card; the hazard refusal card; the health board; the storage
 * risk panel; the recovery drawer; the season summary.
 *
 * Analysis (Partially supported): the Storage desk shows each lot's moisture,
 * wet-holding clock, heating and sample-grade flags with a lot passport, and
 * the herd page shows the ration, its missing components and the abrupt-switch
 * clock, but there is no active-lot assay card before feeding, no hazard
 * refusal, no feed-safety verb, and the mycotoxin index is printed as a bare
 * number with no scale.
 *
 * Results (prompt_results/agent-readiness-v6/feed-hazard-auditor-farmer):
 * partially functional; findings 1 high, 6 medium, 4 low - the provider schema
 * cannot express the advertised feed controls (FH-1), the hazard-lot notice is
 * suppressed for damp/spoiled/wet/copper lots (FH-2), TMR mixing launders
 * hazard labels (FH-3), the hazard health penalty runs four times a day (FH-4),
 * disposal posts an inverted ledger entry (FH-8) and copper head loss has no
 * write-off (FH-9); prior F1-F3 are resolved and F4 (no hazard alert
 * projection) remains open.
 */
const prompt = loadPrompt('scenario-prompts/77-feed-hazard-auditor-farmer.md');

/** The farm office with the Storage desk open. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page on the Feed tab. */
async function feedTab(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: 'Feed' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The active-lot assay is visible before any feed is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    // The lot passport is the only lot readout, and it carries no assay.
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Medium, open) - feedSafetyAssay is the assay of record (moisture >= 18 or quality <= 0.4 contaminated, >= 14 or <= 0.7 suspect) and the sale gate already reads it, but no active-lot card shows it before a feed - the passport shows moisture and a raw mycotoxin index instead, and the hazard lot has no alert projection',
    );
    await expect(
      office.getByRole('region', { name: /active lot/i }),
    ).toBeVisible();
  });

  test('A risky lot is refused with a named hazard, assay values, unchanged state and enabling tools.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: prior F1 is resolved engine-side (FEED_HAZARD_REFUSED carries hazard, assay, enabling tool and unchanged state), but there is no refusal surface in the UI - the refusal lands in the generic outcome banner with no assayed values, hazard name, unchanged-state reassurance or enabling tools',
    );
    await expect(office.getByText(/nothing was fed/i).first()).toBeVisible();
  });

  test('A caller mold label can never erase an assay-derived hazard.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: prior F2 is resolved engine-side (moldRisk = max(feedSafetyAssay(lot), caller), so a clean lot cannot be relabelled to escape), but moldRisk is an ordinary raw form field with no curated label (FH-1 leaves it out of the provider schema), and no assay is shown beside it - "assay used" precedence is never stated',
    );
    await expect(office.getByText(/assay used|your label.*assay/i).first()).toBeVisible();
  });

  test('A first-night health and mortality effect is observable before head loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await feedTab(page);
    // The ration card and its abrupt-switch clock are real.
    await expect(office.getByRole('region', { name: 'Ration', exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: FH-2/FH-4/FH-5 (Medium/Medium/Low) - no feed first-night effect is projected or shown; the hazard health penalty is charged on every phase (four times a day) while mortality and the notice are Night-only, the notice is suppressed for damp/spoiled/wet/copper lots, high and medium risk are numerically identical, and deltas land in the generic receipt instead of a health-board line naming the lot and cause',
    );
    await expect(office.getByText(/first.night/i).first()).toBeVisible();
  });

  test('The UI never calls a notice a quarantine unless a real hold exists, and offers the real recovery actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: FH-6/FH-8 (Low/Medium) - a real hold exists (manage_feed_safety hold/release/dispose/replace/sample sets quarantined and both feed and sale gates read it), but no screen distinguishes a warning from it and no verb exposes it in Guided Farm; release cannot clear a stale assay stamp and disposal posts inventory debit / feed credit',
    );
    await expect(office.getByText(/no hold|warning only/i).first()).toBeVisible();
  });

  test('Storage risk is driven by persisted lot state, and the same truth governs feed and sale quality.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 6 is functional as a storage/sale mechanic, but the storage readout is a lot passport with a raw mycotoxin index and no band or scale (0-100, sample threshold 50), and no single surface ties the same lot state to both feed quality and sale quality',
    );
    await expect(
      office.getByRole('region', { name: /storage risk/i }),
    ).toBeVisible();
    await expect(office.getByText(/mycotoxin.*(of 100|band)/i).first()).toBeVisible();
  });

  test('The season summary separates avoided losses from mitigation costs and from technical support.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 leaves economic viability not established (no 365-day run), and the Animals desk has no feed-safety season summary, so avoided losses, mitigation costs and technical support are never separated',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the feed sheet; lots are chosen from labelled rows with crop and species fit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed sheet with labelled lot rows, crop or species fit - lots are storage records printed with their raw ids, and the lot projection carries no species field',
    );
    await expect(
      office.getByRole('combobox', { name: /lot/i }),
    ).toBeVisible();
  });

  test('Feed kg is bounded by the lot and ration, unit-labelled and defaulted, with the lot remaining and the cost beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await feedTab(page);
    await expect(office.getByRole('region', { name: 'Ration', exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: FH-1 (High) - there is no feed kg field tied to the lot - no bounds, unit, default, lot remaining or cost is shown beside it, and the exported schema cannot express components, rationId, transitionDays, moldRisk, allowHazard and the other controls the description advertises',
    );
    await expect(office.getByRole('spinbutton', { name: /kg/i })).toBeVisible();
  });

  test('A missing assay value reads "not published", never 0, and the mycotoxin index always shows its scale and band.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: the mycotoxin index is a bare number with a warning tone - no 0-100 scale, no band and no sample threshold (50) - and a missing assay has no "not published" state',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
    await expect(office.getByText(/mycotoxin \d+ of 100/i).first()).toBeVisible();
  });

  test('The review shows lot, kg, assay, cost and the health effect before commitment; a refusal ends with "nothing was fed" and a feed ends with a first-night receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await feedTab(page);
    await expect(office.getByRole('region', { name: 'Ration', exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the feed action summary has no feed case, so lot, kg, assay, species fit, cost and the health effect are never restated before commitment, and no first-night receipt exists; the refusal path (FEED_HAZARD_REFUSED) already returns the facts a receipt would show',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px the sheet has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the active-lot card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed sheet or active-lot card to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /active lot/i }),
    ).toBeVisible();
  });
});
