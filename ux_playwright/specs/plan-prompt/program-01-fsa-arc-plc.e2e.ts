import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * FSA ARC/PLC program - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance -> Government programs card; Inbox
 * letters ("Enrolment opens", "Acreage report due", "Payment issued");
 * calendar/deadline rail; Plan-queue "Enrol in ARC/PLC", "Report acreage",
 * "Close program documents"; journal.
 *
 * Analysis (Partially supported): the Programs desk has a searchable program
 * file with financials, a timeline, a spot-check card and a NAV delta, the
 * Money desk pins FSA deadlines once an ARC/PLC application exists, and a
 * three-step Guided application wizard can open the grant form, but there is
 * no eligibility meter, no payment-range calculator, no document checklist, no
 * day-30/137/215 rail before enrolment, and the ARC-vs-PLC election is never
 * explained in the UI.
 *
 * Results (prompt_results/entity-readiness/programs/fsa-arc-plc): partially
 * functional; findings 0 critical, 2 high, 3 medium, 8 low - FA-01 the ARC
 * benchmark price is caller-supplied, FA-02 the payment limit is per crop not
 * per person, FA-03 pre-election eligibility/base acres/constants are hidden,
 * FA-04 the document-closure marker is not year-scoped.
 */
const prompt = loadPrompt('plan-prompt/program-01-fsa-arc-plc.md');

/** Open the Programs desk, where the ARC/PLC program file lives. */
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
  test('A student can enrol, report acreage, close documents and collect a payment without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    // The program file and its record viewer are real; they are just empty.
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    await expect(
      office.getByText('Select a program record on the left to see its details.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no ARC/PLC file exists on the opening farm, so enrolment, acreage reporting, document closing and payment cannot be walked; the wizard is program-agnostic and opens no FSA-specific form',
    );
    // The election is the decision the file never explains: ARC or PLC.
    await expect(office.getByRole('radio', { name: /ARC/ }).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('The AGI ceiling ($900,000), payment limit ($125,000) and 85% base-acre factor are visible and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no eligibility panel exists - the $900,000 ceiling and $125,000 limit live only in the engine (programs.ts:294-302) and a missing value simply disappears instead of reading "not on file"; FA-03 confirms get_programs publishes none of the constants and only post-election crops',
    );
    await expect(office.getByText(/\$900,000/)).toBeVisible();
    await expect(office.getByText(/\$125,000/)).toBeVisible();
    await expect(office.getByText(/85%/)).toBeVisible();
    await expect(office.getByRole('progressbar').first()).toBeVisible();
  });

  test('The three deadlines are impossible to miss and each has a consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: the FSA deadline rail only appears after an arc_plc application exists (observe-alerts.ts:984-998), so day 30, day 137 and day 215 have no countdown or consequence before enrolment; FA-06 confirms buildObservation carries no FSA eligibility or deadline slice',
    );
    await expect(office.getByText(/day 30/)).toBeVisible();
    await expect(office.getByText(/day 137/)).toBeVisible();
    await expect(office.getByText(/day 215/)).toBeVisible();
  });

  test('The spot-check tolerance (5%) and failure path are understandable and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no acreage record exists to be spot-checked - the spot-check card shows a due day and pass/fail but never the 5% tolerance, the current variance or a recovery path',
    );
    await expect(office.getByText(/5% tolerance|variance.*5%/i)).toBeVisible();
  });

  test('Documents must be closed before payment, and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no document checklist exists - the file lists no required documents and close_program_documents has no guided entry; FA-04 shows the closure marker is not year-scoped, so after year one closure is permanently "ready" and stops being a precondition',
    );
    await expect(office.getByText(/document checklist/i)).toBeVisible();
  });

  test('The payment posts exactly once with a statement.', async ({ page }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no payment is posted and no statement exists - the once-only guard is invisible, so "paid once" can only be trusted; FA-02 applies the 12,500,000c limit per crop (up to 37,500,000c/year), and FA-13 can report a payment notice when the ledger once key suppressed the posting',
    );
    await expect(office.getByText(/already paid this year/i)).toBeVisible();
    await expect(office.getByText(/payment statement/i)).toBeVisible();
  });

  test('A rejected or missed case is explained and suggests the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no rejection or missed deadline can occur, and no late-filing path or next valid action is offered; FA-08 also returns a generic PROGRAM_CONFLICT for every ineligibility reason except conservation',
    );
    await expect(office.getByText(/late-filing path/i)).toBeVisible();
  });

  test('The AI cockpit can replay eligibility and the payment calculation.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no ARC/PLC eligibility replay in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or status code appears on the program surface; statuses read "Enrolled", "Reported", "Paid", "Rejected".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no program file exists, so the status words Enrolled, Reported, Paid and Rejected are never rendered as the program state - only a raw status field would show',
    );
    await expect(
      office.getByText(/Not enrolled|Enrolled/).first(),
    ).toBeVisible();
  });

  test('The estimated payment is shown as a labelled range with its formula, never as a settled amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no payment calculator exists - the readout is a non-payable tool and no desk panel invokes it, so no range, formula or "estimate - not guaranteed" label is shown; FA-01 lets a caller-set benchmark price drive the ARC guarantee and FA-09 turns a missing spot price into the maximum payment',
    );
    await expect(office.getByText(/estimate - not guaranteed/i)).toBeVisible();
  });

  test('Each form ends in a stamped in-dialog receipt with the next deadline, and the file, forms and statement share one shell.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no FSA form can be submitted, so no stamped receipt with a next deadline exists',
    );
    await expect(office.getByText(/Enrolled day \d+/i)).toBeVisible();
  });

  test('Acreage fields are whole acres, bounded and unit-labelled, with the total checked against base acres before submit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    // The wizard really opens, with its three named steps.
    await expect(
      office.getByText('Program application', { exact: true }),
    ).toBeVisible();
    const steps = office.getByRole('list', { name: 'Steps' });
    await expect(steps.getByText(/Program/).first()).toBeVisible();
    await expect(steps.getByText(/Acres/).first()).toBeVisible();
    await expect(steps.getByText(/Review/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the application wizard has one free acres input with no per-crop rows, no unit chip and no total checked against base acres',
    );
    await expect(office.getByText(/exceeds base acres/i)).toBeVisible();
  });

  test('At 360 px the program file has no horizontal overflow, targets are 44 px, axe is clean, and a test names the estimate-vs-statement reconciliation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no payment estimate or statement exists to reconcile',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByText(/estimate.*statement|statement.*estimate/i),
    ).toBeVisible();
  });

  test('An unknown AGI, limit or base-acre value reads "not on file", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: the AGI, payment limit and base acres are not shown at all, so an unknown value is never labelled "not on file"; FA-07 falls back to the cash balance as the AGI proxy, so a value is silently invented instead of reported as unknown',
    );
    await expect(office.getByText(/not on file/i).first()).toBeVisible();
  });
});
