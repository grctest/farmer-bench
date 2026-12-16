import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Ecosystem credit sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Ecosystem programmes" card on the
 * Market board with open programmes and eligible fields; an enrolled-field
 * card with an evidence checklist; a credit ledger; a clawback alert; an
 * expiry calendar; a sale form; an enrollment form.
 *
 * Analysis (Partially supported): real programmes, evidence rules, clawback,
 * expiry and two payment paths exist in the engine, and the Programs desk
 * shows records, financials and a timeline, but there is no programme board,
 * evidence checklist, credit ledger with payment paths or expiry calendar, and
 * the credit-sale form asks for a free-text record id.
 *
 * Results (prompt_results/agent-sales-readiness-v2/56-ecosystem-credit-sale-farmer):
 * works with one high finding; findings 1 high, 2 medium, 3 low - clawback is
 * advisory only with no cash debit, standing change or tool (F1), a settled
 * record can never settle again after later-year re-verification (F2),
 * `get_ecosystem_markets` NAV double-counts settled credits (F4), observation
 * hardcodes payment and evidence fields to zero (F3), manual settlement does not
 * stamp typed settlement fields (F5) and two auto-settlement paths use different
 * price bases (F6); verified credits are a real NAV bucket.
 */
const prompt = loadPrompt('sales-prompts/56-ecosystem-credit-sale-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can enroll a field, gather evidence, verify and sell credits without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Enrollment starts from the guided application wizard and the sale is a
    // real action - but the evidence and verify steps do not exist.
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(page.getByText('Program application')).toBeVisible();
    await expect(page.getByText(/evidence/i)).toHaveCount(0);
    await page.keyboard.press('Escape');
    const action = await openAction(page, 'eco-credits');
    await expect(action.getByLabel('Field')).toBeVisible();
    await expect(action.getByLabel('Credit record')).toBeVisible();
    test.fail(
      true,
      'gap: the loop stops at a generic application form and a sale by record id - there is no evidence checklist, no verify verb and no credit ledger to walk',
    );
    await expect(page.getByRole('region', { name: /evidence/i })).toBeVisible();
  });

  test('Evidence gates are visible and stale evidence cannot verify silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No evidence surface: a stale soil test is only discoverable by refusal.
    await expect(office.getByText(/evidence/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: evidence rules are engine-side only - there is no checklist with source, date and freshness, and Verify is not a UI verb at all',
    );
    await expect(office.getByText(/stale/i).first()).toBeVisible();
  });

  test('A credit is paid exactly once; the ledger shows which path paid it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The ecosystem slice is a generic readout of raw keys.
    await expect(office.getByText('Ecosystem credits')).toBeVisible();
    await expect(office.getByText(/payment path|auto-settlement/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no credit ledger exists and no payment path is attributed - the explicit tool and Night auto-settlement can both pay a record, with no overlap guard shown',
    );
    await expect(office.getByText(/payment path|auto-settlement/i).first()).toBeVisible();
  });

  test('Clawback debits cash and is explained with the reason and amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Financial rows can already render a clawback as a debit.
    await expect(
      office.getByText(/clawback|No program records match/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - a clawback can appear as a financial row, but ecosystemPermanenceClawback has no live caller: no alert card with the reason, the multiplier and the due date, and no pay action that debits cash',
    );
    await expect(office.getByText(/2x|2×|multiplier/i).first()).toBeVisible();
  });

  test('Expired credits are retired visibly and do not pay.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Expiry is an engine status transition with no calendar or days-left list.
    await expect(office.getByText(/expired credit|credit expir/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no expiry surface exists - an expired record changes status silently with no countdown, no amount at risk and no retirement statement',
    );
    await expect(office.getByText(/expired credit|credit expir/i).first()).toBeVisible();
  });

  test('The pending value, paid value and NAV treatment are distinguishable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Financials and a NAV delta section are real, but status is a raw field.
    await expect(office.getByText('Financials').first()).toBeVisible();
    await expect(office.getByText('NAV delta').first()).toBeVisible();
    test.fail(
      true,
      'gap: pending and paid are only raw status strings in the record list, with no distinct value treatment and no NAV sentence saying where credit value lives',
    );
    await expect(office.getByText(/pending/i).first()).toBeVisible();
  });

  test('Stacking or duplicate claims are blocked with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    // The engine blocks a field-year claimed elsewhere; no UI shows it.
    await expect(page.getByText(/claimed in another program/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the overlap guard is engine-only - the field list never marks a field-year already claimed elsewhere, so the reason arrives only as a refusal',
    );
    await expect(page.getByText(/claimed in another program/i)).toBeVisible();
  });

  test('No program id, credit id or tool name appears on the board, ledger or sale receipt; fields are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    // Record rows lead with the raw record id in mono.
    test.fail(
      true,
      'gap: program record rows lead with the raw record id in mono, and the credit record is a free-text id with no option list',
    );
    await noEngineIds(page);
  });

  test('Units are always named (carbon credits, lb CO2e, acre-years), the sale quantity is bounded by the verified balance, and the price is engine-derived and read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'eco-credits');
    // The form has no quantity and no unit at all: it settles a whole record.
    await expect(action.getByLabel('Field')).toBeVisible();
    await expect(action.getByRole('spinbutton', { name: /quantity/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no quantity field and no unit on the sale form - the engine settles the whole record at the programme quote, which the UI never shows',
    );
    await expect(action.getByRole('spinbutton', { name: /quantity/i })).toBeVisible();
  });

  test('Pending, paid, expired and clawed-back values are visually and textually distinct; a pending credit is never styled as paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Status is one raw field in the record list, with no icon or styling.
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: status is a raw string field in a list row - there is no word-plus-icon status and no separate styling for pending, paid, expired or clawed back',
    );
    await expect(office.getByText(/verified/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that reconciles to the ledger row, with "Sell another".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'eco-credits');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    // Engine authority (results stage 3): an unknown credit record is refused
    // before any payment and moves no cash.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const cashBefore =
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
        0;
      const refused = await submitTurn(request, sessionId, [
        {
          name: 'settle_ecosystem_credits',
          args: { recordId: 'ux-no-such-record' },
        },
      ]);
      expect(refused.ok, 'an unknown credit record is refused').toBe(false);
      expect(refused.code).toBe('UNKNOWN_RECORD');
      expect(
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0,
        'a refused sale pays nothing',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and offers only the generic do-another - no ledger row status, no units sold and no "Sell another"',
    );
    await expect(action.getByRole('button', { name: /sell another/i })).toBeVisible();
  });

  test('The enrollment and sale flows are keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'eco-credits');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the flows are generic forms with no programme board, evidence checklist or ledger to keyboard through',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
