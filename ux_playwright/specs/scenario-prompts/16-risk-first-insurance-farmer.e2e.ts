import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Risk-first / insurance-and-survival farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Solvency" header,
 * the Coverage board, the Payable wall, the Incident card, the Claims tray and
 * the Seasonal weather strip; the Integrity desk for filings; journal and
 * inbox for every notice.
 *
 * Analysis (Partially supported): the Money desk lists policies with coverage,
 * premium, deductible, expiry and claim status, a guided claim wizard exists,
 * and the Disaster desk carries notice clocks, document checklists, aid pools
 * and a recovery ledger, but there is no Coverage board with key dates and
 * lapse state, no solvency header with a coverage summary, no persistent
 * incident card outside the Security desk, no aid receivable bucket and no
 * insurance result in the season recap.
 */
const prompt = loadPrompt('scenario-prompts/16-risk-first-insurance-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A policy card shows coverage, premium, subsidy, key dates and a lapse state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The policies table already shows some of the card's facts.
    await expect(office.getByText('Policies')).toBeVisible();
    await expect(office.getByRole('table').filter({ hasText: 'Premium' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: policies are a generic records table with coverage, premium, deductible and expiry only - no subsidy, no sales-closing, acreage or premium dates, and no lapse state derived from expiry or status',
    );
    await expect(office.getByText(/subsidy/i)).toBeVisible();
    await expect(office.getByText(/lapse/i)).toBeVisible();
  });

  test('A claim row shows its status stage, required documents, notice window and estimate-versus-paid marker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: a policy row carries at most one claim-status badge - there is no claim row with a stage chip, required documents, notice-window position or an estimate-versus-paid marker',
    );
    await expect(office.getByText(/notice window/i)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('A denial is shown with a plain-language reason and a working appeal path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: no denial surface exists - a policy row can show a status and appeal days left at most, with no plain-language denial reason and no appeal action (appeal_insurance_denial has no catalog card)',
    );
    await expect(office.getByText(/appeal/i)).toBeVisible();
    await expect(office.getByText(/denied|denial/i).first()).toBeVisible();
  });

  test('An open incident is a persistent card with a countdown, playbook actions and their costs - never only a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Incidents do render as a card, but only inside the Security desk.
    await expect(office.getByText('Incidents')).toBeVisible();
    test.fail(
      true,
      'gap: an open incident renders only in the Security desk with no home-surface card, so a player who never opens that tab never sees the countdown or the daily loss; playbook action costs are not shown',
    );
    await expect(page.getByText(/days? left/i).first()).toBeVisible();
    await expect(page.getByText(/playbook/i)).toBeVisible();
  });

  test('Aid and indemnity receivables are separate from cash until posted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Cash', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: cash is one KPI figure with no aid or indemnity receivable bucket beside it - aid is only a remaining pool on the Disaster desk, so a pending payment cannot be told apart from posted cash',
    );
    await expect(office.getByText(/aid receivable/i)).toBeVisible();
  });

  test('The payable wall shows every obligation with its date, and no high-severity item is truncated away.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Obligations are sorted by days left with an amount and due date.
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Obligations panel is a 56-height scrolled list with no funding source and no rule pinning the highest-severity item above the scroll, and no statement that the list is complete',
    );
    await expect(
      office.getByText(/highest.severity|nothing is hidden/i),
    ).toBeVisible();
  });

  test('The season recap separates premiums, indemnities, aid, incident costs and net insurance result.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: no insurance season recap exists - the end-of-year recap has settled and estimated money rows plus score, never premiums, indemnities, aid, incident costs and the net insurance result',
    );
    await expect(office.getByText(/net insurance result/i)).toBeVisible();
  });

  test('No raw tool name, JSON or policy/field/claim id appears on the desk; policy, field and asset pickers show human names with their context.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints raw policy and obligation ids and enabling tool names in monospace, and there is no policy, field or asset picker with context beside the name',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /policy/i }),
    ).toBeVisible();
  });

  test('Acreage is bounded and defaulted to planted acres; every money figure is unit-labelled ($) with tabular figures; a missing estimate says "not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Money is always printed as currency.
    await expect(office.getByText(/\$[\d,]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no acreage control is bounded by or defaulted to planted acres, and a missing estimate renders as an em dash ("not reported") on a policy row instead of the words "not published"',
    );
    await expect(office.getByText(/planted acres/i)).toBeVisible();
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('The premium and claim dialogs show current state (coverage dates, readiness, hold) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The guided claim wizard is real, with its Policy, Incident and Review
    // steps.
    await office.getByRole('button', { name: 'Guided claim' }).click();
    await expect(office.getByText('Insurance claim')).toBeVisible();
    await expect(office.getByText(/policy/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard shows a policy picker and an engine-priced preview, but no coverage dates, claim readiness, missing evidence or adjuster hold beside the choice',
    );
    await expect(
      office.getByText(/coverage dates|readiness|adjuster hold/i),
    ).toBeVisible();
  });

  test('Enroll, incident and claim dialogs end in an in-dialog receipt, and the Finance desk is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies')).toBeVisible();
    // The Finance desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: the claim wizard hands off to the generic action dialog with no in-dialog receipt (coverage dates, incident stage, claim reference and status), and there is no enroll or incident dialog at all',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
  });

  test("A test names the behaviour: a claim row's status stage and estimate-versus-paid marker, and the persistent incident countdown card.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: no claim row carries a status stage with an estimate-versus-paid marker, and no incident countdown card exists outside the Security desk',
    );
    await expect(office.getByText(/estimate until settled/i)).toBeVisible();
    await expect(office.getByText(/countdown/i).first()).toBeVisible();
  });
});
