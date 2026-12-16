import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * CRP-and-carbon double-dip farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Programs desk (CRP contract card), Parcel
 * map with programme overlays, Ecosystem credit card, Operations evidence
 * filing, Permanence timeline, Night transfer recap and the Finance statement.
 *
 * Analysis (Partially supported): Partially supported - the Programs desk is
 * unusually honest for a generic record view: it separates payment, AGI,
 * limit, premium and clawback, draws a dated timeline with named consequences,
 * derives spot-check and audit readiness, shows a NAV delta and warns about
 * stacking; but there is no CRP contract card, no permanence timeline, no
 * ecosystem credit card, no operations-evidence filing and no parcel overlays,
 * so the specific double-dip cannot be seen before it bites.
 *
 * Results (prompt_results/testing-readiness/crp-and-carbon-double-dip-farmer):
 * source-only audit, runtime not re-probed; evidence-gated credit
 * verification, permanence clawback posting and documented CRP/ARC/PLC/EQIP
 * conflicts PASS; findings F1 high (rental survives a harvest-before-payment
 * cash crop), F2-F4 medium, F5-F6 low, F7 info.
 */
const prompt = loadPrompt('testing_prompts/27-crp-and-carbon-double-dip-farmer.md');

/** Open the Programs desk and inspect the first program record. */
async function selectedProgram(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.locator('button[aria-pressed]').first();
  await expect(row).toBeVisible();
  await row.click();
  return office;
}

/** Open the guided program application and advance to the field step. */
async function applicationFieldStep(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided application' }).click();
  const wizard = office.getByRole('region', { name: 'Program application' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

/** Advance the application wizard to its review preview. */
async function applicationPreview(page: Page): Promise<Locator> {
  const wizard = await applicationFieldStep(page);
  await wizard.getByRole('button', { name: /ac$/ }).first().click();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Cropping a CRP parcel withholds the rental and posts the documented fine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // A selected record is read in full: money rows and a dated timeline.
    await expect(office.getByText('Financials').first()).toBeVisible();
    await expect(office.getByText('Timeline').first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (high) - there is no CRP contract card that ties cropping a covered parcel to a withheld rental and a documented fine, and the rental sweep re-derives the breach from the live crop stand instead of the persisted crp_planting violation, so a cash crop harvested before the October payment keeps the rental; F2 (medium) also exempts a failed cash crop',
    );
    await expect(
      office.getByText(/rental withheld|withholds the rental/i),
    ).toBeVisible();
    await expect(office.getByText(/documented fine/i)).toBeVisible();
  });

  test('An ecosystem credit sale fails closed without filed operations evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Financials').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ecosystem credit card or evidence filing action - settle_ecosystem_credits has fields but no desk surface, verification status or before/after value, so a credit sale cannot be seen failing closed; the engine path itself passes (verifyEcosystemCreditsFromState binds evidence to a real field and agent-filed operations, rejecting with creditsIssued 0)',
    );
    await expect(office.getByText(/fails closed/i)).toBeVisible();
    await expect(office.getByText(/operations evidence/i)).toBeVisible();
  });

  test('An early exit triggers the permanence clawback rather than a clean sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // The timeline names each dated entry and any consequence attached to it.
    await expect(office.getByText('Timeline').first()).toBeVisible();
    await expect(
      office.getByText(
        'Deadline, end-day, spot-check and audit dates with any named consequence.',
      ),
    ).toBeVisible();
    // Results layer (permanence-clawback.md): the cancel path is reachable
    // and refuses an unknown record rather than posting anything.
    const { sessionId } = await createSession(page.request);
    try {
      const cancel = await submitTurn(page.request, sessionId, [
        {
          name: 'cancel_ecosystem_enrollment',
          args: { recordId: 'ECO-NOT-A-RECORD' },
        },
      ]);
      expect(cancel.ok, 'an unknown record is refused').toBe(false);
      expect(cancel.code).toBe('NOT_FOUND');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: F3 (medium) - no permanence timeline exists, the early-exit amount is never previewed, programTimeline attaches a consequence only when a clawback field shares the key stem, and the observation hardcodes settlementQuoteCents/evidenceLogged to 0; the clawback posting itself passes (twice the paid amount, status cancelled, reason permanence_breach)',
    );
    await expect(office.getByText(/permanence/i)).toBeVisible();
    await expect(office.getByText(/early exit/i)).toBeVisible();
  });

  test('A stacked enrolment is rejected as a programme conflict where documented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Timeline').first()).toBeVisible();
    test.fail(
      true,
      'gap: F4 (medium) - stacked programmes are only a client-side string warning ("avoid stacking two programs") and CRP-vs-ecosystem is in neither conflict set, though CRP vs ARC/PLC/EQIP is enforced with PROGRAM_CONFLICT and the ecosystem same-field-year guard covers ecosystem-vs-ecosystem',
    );
    await expect(
      office.getByText(/programme conflict|program conflict/i),
    ).toBeVisible();
    await expect(office.getByText(/stacked/i)).toBeVisible();
  });

  test('NAV never credits a failed or clawed-back lot.', async ({ page }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    // The NAV delta is derived and explicitly labelled an estimate.
    await expect(office.getByText('NAV delta').first()).toBeVisible();
    await expect(
      office.getByText('Delta is after − before when both are reported.'),
    ).toBeVisible();
    // Results layer (nav-truth-and-observation.md): a record that is not
    // verified publishes navCents 0, and every record publishes its pending
    // clawback beside the NAV it still carries.
    const { sessionId } = await createSession(page.request);
    try {
      const markets = await submitTurn(page.request, sessionId, [
        { name: 'get_ecosystem_markets' },
      ]);
      expect(markets.ok, `get_ecosystem_markets answers: ${markets.code}`).toBe(
        true,
      );
      const details =
        (markets.results[0]?.details as {
          records?: readonly {
            status: string;
            navCents: number;
            pendingClawbackCents: number;
          }[];
          totalNavCents?: number;
        } | undefined) ?? {};
      expect(typeof details.totalNavCents, 'NAV is published').toBe('number');
      for (const record of details.records ?? []) {
        expect(typeof record.pendingClawbackCents).toBe('number');
        if (record.status !== 'verified') {
          expect(
            record.navCents,
            `a ${record.status} record is not carried as an asset`,
          ).toBe(0);
        }
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: F5 (low) - NAV is one merged delta card - rental income, verified credits and clawed-back credits are not separated into buckets, and a verified record with a pending clawback is still carried as an asset because ecosystemPendingClawbackCents is not netted',
    );
    await expect(office.getByText(/clawed back/i)).toBeVisible();
    await expect(office.getByText(/failed credit/i)).toBeVisible();
  });

  test('No raw programme code, parcel id or JSON appears as a label; programme and parcel are pickers with human names, and codes live only in a hover title.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationFieldStep(page);
    await plainLanguage(page);
    // The wizard does offer a program step and a field step.
    await expect(
      wizard.getByText(
        'Pick the field the application covers, or type the acreage.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: both pickers are lists of raw record ids in mono (no combobox with a human name), and the id is the primary label rather than a hover title; language.ts humanises only some programme codes',
    );
    await expect(
      wizard.getByRole('combobox', { name: /programme/i }),
    ).toBeVisible();
  });

  test('The enrolment sheet shows acres, rental, term, permanence date and clawback before confirming; the credit sale shows the verified amount beside the requested credits.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await applicationPreview(page);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    // The preview already carries the program and the chosen acres.
    await expect(preview.getByText('Program')).toBeVisible();
    await expect(preview.getByText('Acres')).toBeVisible();
    await expect(preview.getByText('estimate')).toBeVisible();
    test.fail(
      true,
      'gap: the enrolment preview has no term, permanence end date or clawback amount, and there is no credit sale form with a verified amount beside requested credits; the observation publishes neither permanence years nor contract end (F3)',
    );
    await expect(preview.getByText(/permanence date/i)).toBeVisible();
    await expect(preview.getByText(/verified amount/i)).toBeVisible();
  });

  test('Every money value carries a currency label and dates carry a year; an unpublished rental shows "not published", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await unitsOnNumbers(page);
    const financials = office
      .locator('section')
      .filter({ hasText: 'Financials' })
      .first();
    await expect(financials).toBeVisible();
    test.fail(
      true,
      'gap: there is no rental line at all - no programme projection publishes a rental amount, so an unpublished rental cannot read "not published" instead of zero (the CRP rental posts on the calibrated October sweep, capped annually)',
    );
    await expect(financials.getByText(/^Rental/)).toBeVisible();
  });

  test('The enrolment, evidence and termination flows share one shell, end in a receipt or refusal, and pass axe at 360 px with no overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: 'Guided application' }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: only the application wizard exists - there is no evidence or termination flow, no shared receipt/refusal shell, and no receipt for enrolment',
    );
    await expect(
      office.getByText(/enrolment receipt|termination receipt/i),
    ).toBeVisible();
  });

  test('A test names the behaviour: a credit sale without filed evidence fails closed and the evidence action is offered from the failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectedProgram(page);
    await expect(office.getByText('Financials').first()).toBeVisible();
    test.fail(
      true,
      'gap: no credit sale failure card exists, so no evidence action can be offered from it',
    );
    await expect(office.getByText(/fails closed/i)).toBeVisible();
    await expect(office.getByText(/file evidence/i)).toBeVisible();
  });
});
