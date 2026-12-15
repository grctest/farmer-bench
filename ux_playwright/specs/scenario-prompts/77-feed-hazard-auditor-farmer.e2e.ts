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
      'gap: feedSafetyAssay is the assay of record and the sale gate already reads it, but no active-lot card shows it before a feed - the passport shows moisture and a raw mycotoxin index instead',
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
      'gap: there is no refusal surface - a refused feed returns an engine code to the generic outcome banner, with no assayed values, hazard name, unchanged-state reassurance or enabling tools',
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
      'gap: moldRisk is an ordinary raw form field with no curated label, and no assay is shown beside it - "assay used" precedence is never stated',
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
      'gap: no feed first-night effect is projected or shown - health and mortality deltas land in the generic receipt, not on a health-board line naming the lot and cause',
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
      'gap: no screen distinguishes a warning from isLotQuarantined, and no hold action is reachable - manage_feed_safety is inside the already-covered manage_livestock, so no verb exposes sample, hold, release, dispose or replace',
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
      'gap: the storage readout is a lot passport with a raw mycotoxin index and no band or scale, and no single surface ties the same lot state to both feed quality and sale quality',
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
      'gap: the Animals desk has no feed-safety season summary, so avoided losses, mitigation costs and technical support are never separated',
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
      'gap: there is no feed sheet with labelled lot rows, crop or species fit - lots are storage records printed with their raw ids',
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
      'gap: there is no feed kg field tied to the lot - no bounds, unit, default, lot remaining or cost is shown beside it',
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
      'gap: the mycotoxin index is a bare number with a warning tone - no 0-100 scale, no band and no sample threshold - and a missing assay has no "not published" state',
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
      'gap: the feed action summary has no feed case, so lot, kg, assay, species fit, cost and the health effect are never restated before commitment, and no first-night receipt exists',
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
