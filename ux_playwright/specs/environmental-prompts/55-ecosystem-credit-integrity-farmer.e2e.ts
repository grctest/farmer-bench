import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Ecosystem credit integrity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the ecosystem desk with the portfolio,
 * enrollment dialog, verification card, permanence banner, NAV line and
 * payment history.
 *
 * Analysis (Partially supported): Partially supported - the engine has a
 * complete enrollment, verification, settlement, NAV, permanence and expiry
 * model with tools to match, but the dashboard offers only generic program
 * records and one free-text settle form; there is no portfolio, verification
 * card, permanence banner or paper-versus-verified distinction anywhere.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer):
 * stages 1-7 audited; findings 0 critical, 3 high, 9 medium, 5 low - the credit
 * loop is wired end-to-end (NAV with a 0.5 forced-liquidation haircut), but a
 * free-text log entry substantiates a claim (ECO-01), the eligible crop is
 * caller-declared (ECO-02), evidence may come from another field (ECO-15), and
 * the persona lens prices a traceability proxy (ECO-10).
 */
const prompt = loadPrompt('environmental-prompts/55-ecosystem-credit-integrity-farmer.md');

/** Call one read-only tool through the API and return its details. */
async function call(
  page: Page,
  name: string,
  args: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [{ name, args }]);
    expect(result.ok, `${name} answers: ${result.code}`).toBe(true);
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The portfolio shows enrolled enterprises, accrued and verified units, status and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Enterprise coverage is the real surface today: one row per enterprise
    // from the server's capability data (integrity-desk.tsx:328-347).
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    // Engine authority (stage 1): the status tool reports record status,
    // credits, NAV and pending clawback, plus the totals.
    const markets = await call(page, 'get_ecosystem_markets');
    expect(Array.isArray(markets['records']), 'records are published').toBe(true);
    expect(typeof markets['totalNavCents']).toBe('number');
    expect(typeof markets['totalPendingClawbackCents']).toBe('number');
    test.fail(
      true,
      'gap: no ecosystem desk or portfolio renders the ecosystem market records - they appear only as generic EntityRecordView rows and program sections, with no accrued/verified unit columns, status chips or NAV (programs-desk.tsx:32-35,429-451); the compact observation hardcodes quote and evidence to zero and names the wrong tool (ECO-08)',
    );
    await expect(office.getByText(/verified units/i).first()).toBeVisible();
    await expect(office.getByText(/accrued units/i).first()).toBeVisible();
    await expect(office.getByText(/\bNAV\b/).first()).toBeVisible();
  });

  test('Enrollment requires a recorded practice and shows the commitment and permanence terms.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment dialog - enroll falls into the generic specialist form with no enterprise picker, no acre bound, no commitment term and no permanence terms (action-catalog.ts:2634-2670); the legacy catalog-term tool skips duplicate, stacking and acreage guards (ECO-03) and the crop eligibility is caller-declared (ECO-02)',
    );
    await expect(office.getByText(/commitment (term|period)/i)).toBeVisible();
    await expect(office.getByText(/permanence/i).first()).toBeVisible();
  });

  test('Verification compares credits to practice and lists gaps when it fails.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: there is no verification card - the generic receipt prints a code, not the evidence checklist or the gap list the engine returns (advanced-systems.ts:2129-2205); verification accepts agent-authored log strings as evidence (ECO-01) and does not bind evidence to the enrolled field (ECO-15)',
    );
    await expect(
      office.getByText(/verification.*gaps|gaps.*verification/i),
    ).toBeVisible();
    await expect(office.getByText(/evidence on file/i)).toBeVisible();
  });

  test('A permanence reversal and record expiry produce a visible clawback with a cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    // The engine really computes the pending clawback and publishes it.
    const markets = await call(page, 'get_ecosystem_markets');
    expect(
      typeof markets['totalPendingClawbackCents'],
      'pending clawback is projected',
    ).toBe('number');
    test.fail(
      true,
      'gap: there is no permanence banner - the clawback and expiry are computed by the engine but surface only as raw record fields or notices, never as an amount with a cause and a record link (ecosystem-markets.ts:680-722,833-929); cancelling a non-breached record is a no-op (ECO-11)',
    );
    await expect(office.getByText(/claw ?back/i).first()).toBeVisible();
    await expect(office.getByText(/expire/i).first()).toBeVisible();
  });

  test('NAV labels the credit value as an estimate until sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    // NAV really carries the bucket: verified, unsettled credits enter at par
    // with a 0.5 forced-liquidation haircut (stage 6).
    const nav = await call(page, 'get_nav_breakdown');
    const components = (nav['components'] ?? {}) as Record<string, unknown>;
    expect(
      typeof components['ecosystemCredits'],
      'the ecosystem credit bucket is in NAV',
    ).toBe('number');
    test.fail(
      true,
      'gap: the ecosystem NAV slice is a single untyped number with no basis line and no "estimate until sale" label (market-desk.tsx:1069-1073; protocol.ts:1451); the status tool NAV disagrees with the scored NAV after settlement (ECO-06)',
    );
    await expect(office.getByText(/estimate until sale/i)).toBeVisible();
  });

  test('Unpublished credit values show an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: unpublished credit values are omitted rather than shown as unavailable with a reason',
    );
    await expect(
      office.getByText(
        /credit value.*(unavailable|not published)|(unavailable|not published).*credit value/i,
      ),
    ).toBeVisible();
  });

  test('No raw enterprise id appears; the enterprise is a picker and acres are bounded to the eligible parcel with a default.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: no enrollment form exists with an enterprise picker and acres bounded to the eligible parcel - recordId is a plain text field with no entity family (action-fields.ts:897-900); claimed acres are only bounded by the field, not the practice area (ECO-05)',
    );
    await expect(office.getByText(/eligible parcel/i)).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: /enterprise/i }),
    ).toBeVisible();
  });

  test('Enrolled, verified and estimated units are visually distinct everywhere; NAV is labelled an estimate until sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      "gap: nothing distinguishes accrued, verified and estimated units - the prompt's central trust rule has no visual carrier, and the NAV has no estimate label",
    );
    await expect(office.getByText(/estimated units/i).first()).toBeVisible();
    await expect(office.getByText(/estimate until sale/i)).toBeVisible();
  });

  test('Enrollment ends in a receipt with the commitment and next verification date, and a permanence reversal names its cause and clawback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: no enrollment receipt exists with the commitment and next verification date, and no permanence reversal names a cause and clawback',
    );
    await expect(office.getByText(/next verification date/i)).toBeVisible();
    await expect(office.getByText(/claw ?back/i).first()).toBeVisible();
  });

  test('At 360 px the portfolio stacks without horizontal overflow and status is a word plus icon.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no portfolio table to stack at 360 px, and no credit status rendered as a word plus icon',
    );
    await expect(
      office.getByRole('region', { name: /Credit portfolio/ }),
    ).toBeVisible();
    await expect(office.getByRole('img', { name: /verified/i })).toBeVisible();
  });

  test('A test names the "enrolled is not verified" case and asserts the gaps list renders.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: enrolled and verified units are not shown side by side, and no gaps list renders for an unverified record',
    );
    await expect(office.getByText(/enrolled is not verified/i)).toBeVisible();
    await expect(office.getByText(/gaps?/i).first()).toBeVisible();
  });
});
