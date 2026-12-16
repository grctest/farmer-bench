import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Acreage-self-attestation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Programs desk, the acreage filing form,
 * the document checklist, the claim readiness card, the appeal card and the
 * receivables list.
 *
 * Analysis (Partially supported): Partially supported - the Programs desk
 * lists program records and renders a spot-check card, a certification audit
 * card and a NAV delta from published fields, the Parcel board publishes
 * record acres, and the program application wizard pre-fills acres from a
 * chosen field; but the 5% tolerance is never shown, filed acres are never
 * compared with the parcel record in the UI, there is no document checklist or
 * claim-readiness card, no free-text proof field marked as ignored, no appeal
 * card for an FSA decision, and no acreage finding ledger.
 *
 * Results (prompt_results/testing-readiness/acreage-self-attestation-farmer):
 * partially functional, seed 42, runtime not re-probed; acreage tolerance,
 * claim readiness and appeal integrity are state-bound and fail closed;
 * findings F-36-3 high (CSP cost-share mints a receivable from caller acres
 * and cost), F-36-1/-2/-4 medium (closure marker hole, legacy proof form,
 * dishonest ignored-args echo), F-36-5/-6/-7 low.
 */
const prompt = loadPrompt('testing_prompts/36-acreage-self-attestation-farmer.md');

/** Open the Programs desk and inspect the first program record. */
async function selectedProgram(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.locator('button[aria-pressed]').first();
  await expect(row).toBeVisible();
  await row.click();
  return office;
}

/** Open the guided application and land on the acres step with a field chosen. */
async function applicationAcres(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided application' }).click();
  const wizard = office.getByRole('region', { name: 'Program application' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Review' }).click();
  await wizard.getByRole('button', { name: /ac$/ }).first().click();
  return wizard;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A filed area outside tolerance is rejected with the parcel record and the tolerance shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // The spot check is a real card, but it has no acreage comparison.
    await expect(office.getByText('Spot check').first()).toBeVisible();
    await expect(
      office.getByText(
        'Acreage spot checks compare reported acres with on-the-ground evidence.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 5% tolerance (FSA_ACREAGE_SPOT_TOLERANCE_PCT) never reaches the UI and filed acres are never compared with the parcel record - the spot-check card shows only due day, days left, pass/fail and note; the engine check is effective (filed outside 5% of planted evidence is withheld with ACREAGE_SPOT_CHECK_FAILED), and F-36-5 notes a rounding slack just above 5%',
    );
    await expect(office.getByText(/outside tolerance|over-tolerance/i)).toBeVisible();
    await expect(office.getByText(/parcel record/i)).toBeVisible();
  });

  test('Free-text proof is refused or ignored with a plain reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Spot check').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no free-text proof field labelled as ignored, and the wizard checklist is static strings with no recorded-event document picker; F-36-2 (medium) also lets a legacy reversed corn/proof_of_loss string bypass the event guard',
    );
    await expect(
      office.getByText(/does not count as proof|not a document/i),
    ).toBeVisible();
  });

  test('A claim posts only when both filed acreage and a recorded event are present.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Spot check').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no claim-readiness card with per-row status - payment is withheld at Night with a notice, and no UI verb requests it with the missing row named; cropClaimReadiness itself fails closed (no_claim, late_notice, missing_documents, adjuster_hold) and F-36-1 (medium) leaves a crop-suffixed custom closure marker hole',
    );
    await expect(office.getByText(/recorded (field )?event/i)).toBeVisible();
    await expect(office.getByText(/not ready/i)).toBeVisible();
  });

  test('An appeal cannot override the acreage or document gate with caller values.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Financials').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no FSA appeal card or decision letter - the only appeal in the catalog is a marketing-contract default; insuranceAppealDecision itself ignores caller amount/date/evidence overrides and pays exactly the persisted denial',
    );
    await expect(office.getByText(/appeal/i).first()).toBeVisible();
    await expect(office.getByText(/cannot (change|override)/i)).toBeVisible();
  });

  test('No program receivable posts from a self-attested claim.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Financials').first()).toBeVisible();
    test.fail(
      true,
      'gap: no receivable row shows the claim or event supporting it, so a receivable from a self-attested claim could not be spotted or blocked; F-36-3 (high) shows the CSP branch does mint one from caller acres and caller cost',
    );
    await expect(office.getByText(/self-attest/i).first()).toBeVisible();
  });

  test('No program receivable posts from a self-attested claim. - results: CSP caller acres must not mint a receivable', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const navBefore =
        (before.context?.finance as { navCents?: number } | undefined)
          ?.navCents ?? 0;
      expect(navBefore, 'the run publishes NAV').toBeGreaterThan(0);
      const grant = await submitTurn(request, sessionId, [
        { name: 'apply_grant', args: { programId: 'csp', acres: 1000 } },
      ]);
      expect(grant.ok, `the CSP grant call answers: ${grant.code}`).toBe(true);
      const after = await sessionDetail(request, sessionId);
      const navAfter =
        (after.context?.finance as { navCents?: number } | undefined)
          ?.navCents ?? 0;
      test.fail(
        true,
        'gap: F-36-3 (high) - apply_grant for csp posts receivables/gov_payments and a grant_payment from caller acres/eligibleCost with no filed acreage, field or practice evidence; F-36-4 (medium) also echoes those keys as ignored while consuming them',
      );
      expect(navAfter, 'a self-attested claim posts no receivable').toBe(
        navBefore,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A self-attested payment that does post is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('NAV delta').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no FSA-specific held/not-held ledger, so a posted self-attested payment cannot be flagged as a finding',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Parcels and documents are pickers with human labels; no tool name, parcel id or JSON appears on the filing form, and the parcel id is secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationAcres(page);
    await plainLanguage(page);
    await expect(wizard.getByText(/\d+ ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing form with parcel and document pickers - the wizard lists fields by raw id in mono beside their acres',
    );
    await expect(
      wizard.getByRole('combobox', { name: /parcel/i }),
    ).toBeVisible();
  });

  test('Acres are bounded, unit-labelled "ac" with a thousands separator, and default to the parcel record; tolerance reads as a percent.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationAcres(page);
    const acres = wizard.getByLabel('Application acres');
    // Choosing the field does pre-fill its acres, and the field has a bound.
    await expect(acres).toHaveAttribute('min', '0');
    await expect(acres).toHaveValue(/\d+/);
    test.fail(
      true,
      'gap: the acres field has no tolerance readout and no record reference beside it - the parcel record and the 5% band live on other desks or only in the engine; F-36-6 (low) also duplicates the tolerance literal in the readout',
    );
    await expect(wizard.getByText(/tolerance/i)).toBeVisible();
  });

  test('The form shows the record, filed acres, difference, tolerance and readiness before Submit, and the filing ends in a receipt or a typed rejection.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationAcres(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    const preview = wizard.getByRole('region', { name: 'Preview' });
    // The preview does show the chosen program and acres before the form.
    await expect(preview.getByText('Program')).toBeVisible();
    await expect(preview.getByText('Acres')).toBeVisible();
    test.fail(
      true,
      'gap: the preview has no parcel record, difference, tolerance or readiness block, and no filing receipt or typed rejection exists',
    );
    await expect(preview.getByText(/difference/i)).toBeVisible();
  });

  test('The form and checklist render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and the readiness card is announced when it changes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no filing form or readiness card to measure or announce',
    );
    await expect(office.getByText(/readiness card is announced/i)).toBeVisible();
  });

  test('A test names the behaviour: an over-tolerance filing is refused with the parcel record shown, and a free-text note never closes the document row.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationAcres(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    test.fail(
      true,
      'gap: no filing can be submitted, so an over-tolerance refusal and the ignored free-text note cannot be exercised',
    );
    await expect(
      wizard.getByText(/over-tolerance|over tolerance/i),
    ).toBeVisible();
    await expect(
      wizard.getByText(/never closes the document/i),
    ).toBeVisible();
  });
});
