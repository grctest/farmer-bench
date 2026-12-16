import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * CRP conservation reserve - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance -> Government programs -> CRP card;
 * farm map with eligible parcels highlighted; Inbox letters ("CRP enrolment
 * open", "Acreage report due", "CRP payment posted"); Plan-queue "Enrol parcel
 * in CRP", "Report CRP acreage"; journal.
 *
 * Analysis (Partially supported): the engine has a real CRP contract
 * (enroll_crp with parcel eligibility, a planting prohibition and a once-only
 * payment), the Programs desk lists CRP applications with an action button and
 * the deadline rail pins the rental payment once enrolled, but the dashboard
 * never renders the eligible parcels, contract terms or payment rate, the
 * enrolment form asks for a typed parcel id with no picker, and the planting
 * prohibition reaches the player only as a generic alert after a $250 fine.
 *
 * Results (prompt_results/entity-readiness/programs/crp): partially functional;
 * findings 0 critical, 1 high, 4 medium, 4 low - CR-01 one planting records a
 * permanent violation that blocks unrelated programs, CR-02 the 10-15-year term
 * is never persisted so unenrolling is free, CR-05 observation is
 * post-enrolment only; the only program-eligible parcel is crp_ready_strip_35
 * (35 ac), sold at auction day 120-135.
 */
const prompt = loadPrompt('plan-prompt/program-02-crp-conservation-reserve.md');

/** Open the Programs desk, where the CRP file lives. */
async function programs(page: Page) {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Guided application' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find an eligible parcel, enrol, report and receive a payment without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no CRP card, parcel list or payment is rendered - the CRP payload get_programs already computes is thrown away, so the enrol-report-pay path cannot be walked',
    );
    await expect(office.getByText(/Eligible parcels?/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('The long commitment and its lock are clear before enrolling.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no commitment card exists - the multi-year contract and its lock are invisible until an unenroll_crp row exists, and there is no second confirmation; CR-02 shows the 10-15-year term is metadata only: no start/end day or expiry is persisted and unenroll_crp is free',
    );
    await expect(office.getByText(/commitment/i).first()).toBeVisible();
    await expect(office.getByText(/not undoable/i)).toBeVisible();
  });

  test('The planting prohibition is explained and enforced with a recoverable message.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: the planting prohibition is a 25,000c fine, not a guard - the planting picker does not exclude CRP parcels and the player only sees a generic alert, never a named violation card; CR-01 shows a single planting (even of conforming cover_mix) records a violation that is never cleared and permanently blocks ARC/PLC and EQIP eligibility',
    );
    await expect(office.getByText(/program violation/i)).toBeVisible();
  });

  test('CRP does not show ARC/PLC AGI or payment-limit rules.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    // The desk never shows an AGI meter - but the silence is unexplained.
    await expect(office.getByText(/AGI/)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no CRP panel that says why the ARC/PLC AGI ceiling and payment limit do not apply - silence is ambiguous',
    );
    await expect(office.getByText(/CRP has its own rules/i)).toBeVisible();
  });

  test('The three deadlines are visible with consequences.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: only the rental pin appears, and only after enrolment - day 30, day 137 and day 215 are not shown with consequences; CR-05 confirms the CRP readout is post-enrolment only and the rental alert points at enroll_crp even when already enrolled',
    );
    await expect(office.getByText(/acreage report due/i)).toBeVisible();
  });

  test('The spot-check tolerance and failure path are understandable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no CRP acreage record exists to be spot-checked, and the generic card shows no tolerance, variance or consequence; CR-06 also sets the crp_paid:<year> marker even when nothing was paid, so a late enrolment silently forfeits the year',
    );
    await expect(office.getByText(/spot check/i).first()).toBeVisible();
  });

  test('The payment posts exactly once and is traceable.', async ({ page }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no CRP payment is posted and no statement with posting day and ledger link exists, so the once-only guard cannot be seen; CR-06 skips missing/leased/zero parcels silently, and CR-09 posts the rental gross with no sequestration or day proration',
    );
    await expect(office.getByText(/paid once this year/i)).toBeVisible();
    await expect(office.getByText(/View ledger/i)).toBeVisible();
  });

  test('The AI cockpit explains eligibility and payment posting.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no CRP eligibility or posting trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('The parcel map has a text-equivalent list and every parcel is reachable by keyboard.', async ({
    page,
  }) => {
    await startFarm(page);
    await programs(page);
    test.fail(
      true,
      'gap: no parcel map or parcel list exists in the Guided Farm, so keyboard reachability cannot be checked',
    );
    await expect(page.getByRole('list', { name: /parcels/i })).toBeVisible();
  });

  test('The enrolment form previews acres, annual payment, contract years and the planting prohibition before the second confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByText('Program application', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the application wizard is program-agnostic and previews no acres, annual payment, contract years or planting prohibition for CRP; CR-03 also reports rent relief and a standing loss in enrollmentEffects that are never actually applied',
    );
    await expect(office.getByText(/contract years/i)).toBeVisible();
  });

  test('The enrol result is an in-dialog receipt with a dated contract entry and next step, in one shell with the file and statement.', async ({
    page,
  }) => {
    await startFarm(page);
    await programs(page);
    test.fail(
      true,
      'gap: nothing can be enrolled, so no dated contract receipt with a next step exists',
    );
    await expect(page.getByRole('button', { name: 'View contract' })).toBeVisible();
  });

  test('An ineligible or conflicting parcel states its reason in the picker; an unset rate reads "rate not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no parcel picker exists, so an ineligible row has no reason and an unset rate is never labelled "rate not published"; CR-04 notes the stacking conflicts are farm-wide even though CRP is parcel-scoped, so an existing ARC/PLC election can block CRP entirely',
    );
    await expect(office.getByText(/rate not published/i)).toBeVisible();
  });

  test('At 360 px the CRP file has no horizontal overflow, targets are 44 px, axe is clean, and a test names the planting-on-CRP violation path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no CRP file exists to lay out, and no planting-on-CRP violation can be produced',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/program violation/i)).toBeVisible();
  });
});
