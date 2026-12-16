import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Certification premium - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Certification card in the farm state
 * column; a "Certification inspector" event card; a premium chip on sale
 * previews; the Market board's certified-channel section.
 *
 * Analysis (Partially supported): the Certification desk is a real surface: it
 * lists each programme with status, premium, fee per acre, record count, audit
 * chance and transition length, adds welfare and grass-fed cards and a guided
 * application wizard, and the engine carries the full lifecycle from applying
 * through transition, certification, suspension, revocation and reinstatement,
 * with the premium printed on the elevator ticket.
 *
 * Results (prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer):
 * works with gaps; findings 1 high, 2 medium, 4 low - the premium is prorated by
 * acres over sale units (H1), sell_spot discards the audit consequence on a
 * later refusal (M1), a skipped Night audit is stamped as failed (M2), the
 * transitional definition has two divergent authorities (L1), expectedRecords
 * covers one year (L2), reinstatement rewrites audit history (L3) and the audit
 * trusts record shape over corroboration (L4).
 */
const prompt = loadPrompt('sales-prompts/23-certification-premium-farmer.md');

/** The farm office with the Certification desk open. */
async function certificationDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Certification programs').first()).toBeVisible();
  return office;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A player can apply, progress through transition, pass an audit and sell certified without reading a tool name or JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(
      office.getByRole('button', { name: 'Guided application' }),
    ).toBeVisible();
    await plainLanguage(page);
    // Engine authority (stage 2, stage 3): the transitional programme is
    // published with its one-season profile - 9% premium, $15/acre fee, 35%
    // audit chance and two records a year.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_certifications', args: {} },
      ]);
      expect(read.ok, `certifications should read: ${read.code}`).toBe(true);
      const programs = detailsOf(read)['availablePrograms'] as readonly Record<
        string,
        unknown
      >[];
      const transitional = programs.find(
        (program) => program['id'] === 'organic_transitional',
      );
      expect(
        transitional,
        'the transitional organic programme is published',
      ).toBeDefined();
      expect(transitional?.['premiumPct'], 'it advertises 9%').toBe(9);
      expect(
        transitional?.['feeCentsPerAcre'],
        'it charges $15 per acre',
      ).toBe(1500);
      expect(
        transitional?.['auditProbabilityPct'],
        'it audits 35% of claims',
      ).toBe(35);
      expect(
        transitional?.['annualRecordRequirement'],
        'it needs two records a year',
      ).toBe(2);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the guided application opens a wizard, but no transition stage, audit dialog or certified-sale path is reachable from the desk, and no readiness score exists',
    );
    await expect(office.getByText(/audit readiness/i)).toBeVisible();
  });

  test('The premium appears on a sale quote only while the certificate is active.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    // The desk does publish each programme's premium and status.
    await expect(
      office
        .getByRole('columnheader', { name: 'Premium' })
        .or(office.getByText('No certification programs published for this session.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the premium resolves only at settlement and prints on the elevator ticket - no pre-sale quote carries a certification line that could be withheld when the certificate is inactive; H1 also prorates the 9% headline by acres over sale units, so the quote cannot predict the paid rate',
    );
    await expect(office.getByText(/certificate revoked/i)).toBeVisible();
  });

  test('A failed audit visibly revokes the certificate and removes the premium from the next sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    await expect(
      office
        .getByRole('columnheader', { name: 'Status' })
        .or(office.getByText('No certification programs published for this session.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk can show a suspension but no audit result revokes a certificate in the UI, and no next sale preview drops its premium; M1 lets a refused sell_spot discard the suspension, and M2 stamps a skipped Night audit as failed',
    );
    await expect(office.getByText(/revoked/i).first()).toBeVisible();
  });

  test('Premium channels are shown as closed after revocation, not merely relabeled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: the Market board has no certified-channel section, so closure after revocation is never shown',
    );
    await expect(office.getByText(/channels are closed/i)).toBeVisible();
  });

  test('Transitional product is labeled clearly and cannot be sold as fully certified.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: transitional status is an application option and an alert only - no lot or sale form carries a transitional label, so a transitional lot cannot be told from a certified one at sale; L1 also keeps two divergent authorities for the transitional definition',
    );
    await expect(office.getByText(/transitional/i).first()).toBeVisible();
  });

  test('The audit dialog warns that failure may revoke before the player confirms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: there is no audit dialog at all, so no pre-confirm revocation warning exists',
    );
    await expect(office.getByText(/may revoke/i)).toBeVisible();
  });

  test('Every finding in the audit report points to a fixable requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: no audit report with ranked findings and fix links exists - per-record audit fields are parsed but never grouped into a report; L4 also lets the audit trust record shape without corroboration',
    );
    await expect(office.getByText(/audit report/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links back to the certification card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: no audit result is posted to the journal or inbox with a link back to the certification card',
    );
    await expect(
      office.getByText(/links back to the certification/i),
    ).toBeVisible();
  });

  test('The premium multiplier on a sale quote is the one active at settlement; a revoked certificate shows "no premium" with the finding that caused it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: no sale quote shows a certification multiplier, and no revoked state names the finding beside "no premium"; H1 makes the settlement rate the headline rate times min(1, acres / saleUnits)',
    );
    await expect(office.getByText(/no premium/i)).toBeVisible();
  });

  test('The audit dialog shows the fee, window, readiness score and revocation warning before Confirm, and ends in a report receipt with fixable findings.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: there is no audit dialog with fee, window, readiness score and revocation warning, and no report receipt',
    );
    await expect(office.getByText(/readiness score/i)).toBeVisible();
  });

  test('Every date and money field is bounded, formatted and labelled; a missing date reads "not scheduled", never today.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    // The table is honest about unpublished cells.
    await expect(
      office
        .getByText(/a missing cell is not published/i)
        .or(office.getByText('No certification programs published for this session.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a missing audit or renewal date reads "not published", not "not scheduled", and no bounded date picker exists',
    );
    await expect(office.getByText(/not scheduled/i)).toBeVisible();
  });

  test('At 360 px the certification card and dossier have no horizontal overflow, targets are 44 px, and axe is clean with the audit dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that a failed audit removes the premium from the next sale preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    test.fail(
      true,
      'gap: no next sale preview reflects a failed audit, so the removal cannot be observed; L3 also lets a paid reinstatement rewrite lastAuditPassed to true',
    );
    await expect(office.getByText(/next sale preview/i)).toBeVisible();
  });
});
