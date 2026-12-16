import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Lender-covenant and collateral farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Lender" header
 * (rating, borrowing base, next review, covenant lights), the covenant board,
 * the collateral shelf, the package checklist, the guarantee quote card and
 * the distress tray.
 *
 * Analysis (Partially supported): the Finance desk already shows a Lender
 * shelf with pledged lots and a payoff path, a covenant table with threshold,
 * actual, status and days left, a collateral/lien table, borrowing-base
 * headroom, an emergency-credit card and NAV buckets, while the engine refuses
 * sales of liened assets and runs review-window and package logic; but there
 * is no package checklist, guarantee quote card, distress tray, what-if
 * calculator or review-window board.
 *
 * Results (prompt_results/agent-readiness-v6/lender-covenant-collateral-farmer):
 * partially ready; the lender loop is live in source - state-derived collateral
 * and borrowing base, pledge/payoff/release markers with all-outlet lien
 * guards, a Night covenant check with waiver fees, rate step-ups, cure
 * deadlines and default, a package-gated operating-line rollover, and
 * scheduled disbursements that issue term loans once - findings 2 high, 1
 * medium, 2 low: an unconsented operating-line draw writes a permanent breach
 * marker that later consent never clears (LEND-01), a government-guaranteed
 * request schedules requested + guaranteed principal while charging the fee on
 * the requested share (LEND-02), a lien payoff artifact survives new borrowing
 * (LEND-03), pledge_collateral accepts an unvalidated loan id (LEND-04) and
 * prompt-named implementation maps are absent (LEND-05); economics not
 * verifiable.
 */
const prompt = loadPrompt('scenario-prompts/43-lender-covenant-collateral-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('What-if values are visibly separate from live values and never mutate state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no what-if guarantee calculator at all, so no what-if value can be separated from live values - guaranteePricingCents is applied inside request_credit, never quoted',
    );
    await expect(office.getByText(/what-if/i).first()).toBeVisible();
    await expect(office.getByText(/quote only/i).first()).toBeVisible();
    // Engine authority (stage 1): the what-if reassigns local variables only
    // and returns the original state - no caller value reaches the persisted
    // check.
    await expect(office.getByText(/never writes state/i).first()).toBeVisible();
  });

  test('Each covenant shows its threshold, current value, headroom, status and next remedy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The covenant table publishes threshold, actual, status and days left...
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: covenantRows derives a status from threshold and direction, but no headroom number, last check or remedy is shown - the player must do the subtraction and cannot see what a breach would cost',
    );
    const board = office.getByRole('region', { name: 'Covenant board' });
    await expect(board).toBeVisible();
    for (const line of ['Threshold', 'Current', 'Headroom', 'Status', 'Remedy']) {
      await expect(board.getByText(line).first()).toBeVisible();
    }
    // Engine authority (stage 2): checks start day 306, a waiver fee posts once
    // per year and covenant, and an uncured breach defaults after the cure
    // window. LEND-01: the new-debt marker is never cleared by consent.
    await expect(board.getByText(/day 306/).first()).toBeVisible();
    await expect(board.getByText(/waiver fee.*once/i).first()).toBeVisible();
    await expect(board.getByText(/cure window/i).first()).toBeVisible();
    await expect(board.getByText(/consent clears the marker/i).first()).toBeVisible();
  });

  test('The collateral shelf shows engine value, advance rate, pledged value, lien holder and release condition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Pledged lots and lien rows are shown today, when the farm has any.
    const pledged = office.getByText(/pledged/i).first();
    if (await pledged.isVisible().catch(() => false)) {
      await expect(pledged).toBeVisible();
    }
    test.fail(
      true,
      'gap: no collateral shelf lists engine value, advance rate, pledged value, lien holder and release condition per asset - the tables show value and lien only, and the release is a payoff button',
    );
    const shelf = office.getByRole('region', { name: 'Collateral shelf' });
    await expect(shelf).toBeVisible();
    for (const field of ['Advance rate', 'Pledged value', 'Lien holder', 'Release condition']) {
      await expect(shelf.getByText(field)).toBeVisible();
    }
    // LEND-03 (Medium): a payoff artifact survives re-borrowing, so release can
    // clear the lien while the line is drawn. Release must re-check that the
    // operating principal is zero.
    await expect(shelf.getByText(/operating principal is zero/i).first()).toBeVisible();
  });

  test('A liened asset cannot be sold from any outlet, and the block names the loan and the release action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The lender shelf lists pledged lots with a payoff path, when any exist.
    const pledged = office.getByText(/pledged/i).first();
    if (await pledged.isVisible().catch(() => false)) {
      await expect(pledged).toBeVisible();
    }
    test.fail(
      true,
      'gap: the sale block exists only when the player attempts the sale (SALE_REQUIRES_LIEN_RELEASE); it names no loan behind the lien and links no release action, and the shelf shows no lien holder',
    );
    const block = office.getByRole('region', { name: 'Lien block' });
    await expect(block).toBeVisible();
    await expect(block.getByText(/loan/i).first()).toBeVisible();
    await expect(block.getByRole('button', { name: /release/i })).toBeVisible();
    // Engine authority (stage 3): the same lienSaleGuard is consumed by every
    // consumed-lot outlet and asset disposal, so the block is not outlet-local.
    await expect(block.getByText(/all outlets/i).first()).toBeVisible();
  });

  test("The package checklist shows each document's status and its effect on limits or spread.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no package checklist lists required documents with their status or their effect on limits and spread - file_lender_package is reachable only as a form, and the review-window boundaries are invisible',
    );
    const checklist = office.getByRole('region', { name: 'Package checklist' });
    await expect(checklist).toBeVisible();
    await expect(checklist.getByText(/missing|received/i).first()).toBeVisible();
    await expect(checklist.getByText(/limit|spread/i).first()).toBeVisible();
    // Engine authority (stage 4): documents are year-stamped, a prior year
    // cannot satisfy this one, and the day-275 rollover freezes an incomplete
    // package at current debt.
    await expect(checklist.getByText(/year-stamped/i).first()).toBeVisible();
    await expect(checklist.getByText(/day 275/).first()).toBeVisible();
    await expect(checklist.getByText(/frozen/i).first()).toBeVisible();
  });

  test('A guarantee quote is labeled as a quote and the request is a separate action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no guarantee quote card exists, so nothing is labelled "quote only" and no request action stands apart from it',
    );
    await expect(office.getByText(/quote only/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /request/i }).first(),
    ).toBeVisible();
    // LEND-02 (High): a 90% guarantee must cover 90% of one loan, not add 90%
    // more principal; the fee is 150 bps of the covered share and the rate
    // discount 200 bps times that share.
    await expect(office.getByText(/90%/).first()).toBeVisible();
    await expect(office.getByText(/150 bps/).first()).toBeVisible();
    await expect(office.getByText(/200 bps/).first()).toBeVisible();
    await expect(office.getByText(/principal is the request/i).first()).toBeVisible();
  });

  test('Credit access reconciles applications, disbursements, interest, fees, cash, debt and NAV for the season.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown').first()).toBeVisible();
    test.fail(
      true,
      'gap: no season table reconciles applications, disbursements, interest, fees, cash, debt and NAV for credit access - only a finance calendar, obligation rows and NAV buckets exist',
    );
    const access = office.getByRole('region', { name: 'Credit access' });
    await expect(access).toBeVisible();
    for (const line of ['Applications', 'Disbursements', 'Interest', 'Fees', 'NAV']) {
      await expect(access.getByText(line).first()).toBeVisible();
    }
    // Engine authority (stage 7): each scheduled disbursement issues a term
    // loan once at the stored approved rate; caller rate keys are ignored.
    await expect(access.getByText(/issued once/i).first()).toBeVisible();
    await expect(access.getByText(/stored approved rate/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the Lender header, board or shelf; loans, assets and documents are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    // Engine authority (stage 1): the lender and credit reads are phase-free
    // and read-only, so the board can show them all day.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of ['get_lender_status', 'get_credit_status']) {
        const tool = context.tools?.find((entry) => entry.name === name);
        expect(tool, `${name} is advertised`).toBeDefined();
        expect(tool?.readOnly, `${name} only reads`).toBe(true);
        expect(tool?.phase, `${name} works in every phase`).toBe('*');
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Money desk prints raw record ids and tool names in the open (mono ids in the records list and the enabling tool on obligations)',
    );
    await noEngineIds(page);
  });

  test('Draw and request amounts are bounded by headroom or cap, unit-labelled and defaulted; an over-limit entry shows its error at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no draw or request amount field is rendered with a headroom bound, a $ unit and a default - the line is a static readout, and the amount form has no visible bound under it',
    );
    const draw = office.getByRole('spinbutton', { name: /amount/i }).first();
    await expect(draw).toBeVisible();
    await expect(draw).toHaveAttribute('max');
    await expect(office.getByText(/\$/).first()).toBeVisible();
    await expect(office.getByText(/over the limit|exceeds headroom/i)).toBeVisible();
    // The guarantee slider is a bounded 0-100% what-if in 5% steps.
    await expect(office.getByText(/0 to 100.*5/i).first()).toBeVisible();
  });

  test('Borrowing base, covenant headroom and lien state sit beside each choice, and what-if values are visually distinct from live values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The borrowing-base headroom is shown and honestly marked derived.
    await expect(office.getByText(/headroom/i).first()).toBeVisible();
    const derived = office.getByText(/derived/i).first();
    if (await derived.isVisible().catch(() => false)) {
      await expect(derived).toBeVisible();
    }
    test.fail(
      true,
      'gap: no credit or collateral choice carries the borrowing base, covenant headroom and lien state beside it, and no what-if value exists',
    );
    const header = office.getByRole('region', { name: 'Lender header' });
    await expect(header).toBeVisible();
    await expect(header.getByText(/headroom/i).first()).toBeVisible();
    await expect(header.getByText(/lien/i).first()).toBeVisible();
  });

  test('A pledge ends in an in-dialog receipt, and a test names it: pledging an asset raises the borrowing base and marks the asset liened everywhere it is listed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no pledge flow exists with an in-dialog receipt showing the borrowing base before and after and the asset marked liened everywhere - the pledge is a generic form and the shelf is a separate table',
    );
    const receipt = office.getByRole('region', { name: 'Pledge receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/borrowing base/i).first()).toBeVisible();
    await expect(receipt.getByText(/liened/i).first()).toBeVisible();
    await expect(receipt.getByRole('button', { name: /do another/i })).toBeVisible();
    // LEND-04 (Low): the pledged loan id must name a real loan.
    await expect(receipt.getByText(/loan id validated/i)).toBeVisible();
  });
});
