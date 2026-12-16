import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Acreage-report and spot-check farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Programs desk with an FSA card (base acres,
 * APH, filed vs planted, deadlines), an Acreage report wizard, a Spot-check
 * readiness panel, a Documents checklist, a Stacking map of programs, a
 * Receivables strip, suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): the Programs desk has a real application
 * wizard with a three-line plan preview, per-record timeline, spot-check and
 * audit sections, NAV delta and related deadlines, and the FSA engine already
 * computes base acres, planted evidence, filed acres, tolerance and a
 * non-payable payment estimate, but none of that comparison reaches the
 * player, and acreage filing, document closure, stacking and receivables are
 * generic tool dialogs with no desk surface.
 *
 * Results (prompt_results/agent-readiness-v6/acreage-report-spot-check-farmer):
 * partially functional; AC-01 leaves two FSA deadline authorities, AC-02 lets
 * caller-listed documents close the payment gate, and AC-03 falls the spot
 * check back to base acres so a fallow farm can pass and be paid.
 */
const prompt = loadPrompt('scenario-prompts/91-acreage-report-spot-check-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The FSA card shows filed versus planted acres per crop before any report is filed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no FSA card - the desk is a searchable record list plus a detail pane, and filed-versus-planted acres per crop never reaches the player; Results stage 1 shows get_fsa_payment already publishes base acres, APH, filed acreage, spot check and receivable valuation',
    );
    const card = office.getByRole('region', { name: /FSA card/i });
    await expect(card).toBeVisible();
    await expect(card.getByText(/filed/i).first()).toBeVisible();
    await expect(card.getByText(/planted/i).first()).toBeVisible();
  });

  test('The spot-check panel shows the tolerance as a percentage with the acres behind it and the evidence source.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Spot check card exists only inside a selected record and publishes due day, days left and free-text note - no tolerance percentage, no acres behind it and no evidence source; Results AC-03 (Medium) shows the planted evidence can fall back to base acres, and AC-08 (Low) reuses one code for zero-planted and under-filing',
    );
    // Engine authority (stage 1/3): the FSA readout is non-payable and names
    // the evidence source behind planted acres.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const fsa = await submitTurn(page.request, sessionId, [
        { name: 'get_fsa_payment', args: { programId: 'arc_plc', crop: 'corn' } },
      ]);
      const details = fsa.results[0]?.details;
      expect(details?.['payable'], 'the FSA readout is an estimate').toBe(false);
      expect(typeof details?.['plantedAcres']).toBe('number');
      expect(['standing', 'field_history', 'base_acres']).toContain(
        details?.['plantedSource'],
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    await expect(
      office.getByText(/tolerance.*acres|acres.*tolerance/i).first(),
    ).toBeVisible();
  });

  test('An over-filed or under-filed report is flagged before payment day, not only at payment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no report can be filed from the desk and no over- or under-filed flag exists before payment day; the Spot check card only reports a past result; Results stage 2 shows filing refuses after day 137 with both deadline authorities in the payload, and AC-06/AC-07 leave a legacy no-day report timely and read acres and day from different rows',
    );
    await expect(office.getByText(/over-filed|under-filed/i).first()).toBeVisible();
  });

  test('Document closure lists each required document and refuses a missing one by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no documents checklist exists - close_program_documents is an engine tool with no per-document row and no refusal that names a missing document; Results AC-02 (High) shows caller-listed document ids are persisted as filed evidence and release the FSA payment, and AC-09 leaves references unbounded',
    );
    await expect(
      office.getByRole('heading', { name: /documents checklist/i }),
    ).toBeVisible();
  });

  test('A stacking conflict is shown before the application, with the conflicting programs named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided application' }).click();
    // The wizard preview does list stacking warnings from records...
    await expect(
      office.getByRole('heading', { name: 'Program application' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stacking is only prose in the wizard preview about another record of the same kind - there is no stacking map with named conflicting programs before applying; Results stage 5 verifies conflicts are symmetric and refused before mutation with state unchanged',
    );
    await expect(
      office.getByRole('heading', { name: /stacking/i }),
    ).toBeVisible();
  });

  test('Payments distinguish cash-at-payment from receivables, and a haircut shows the balance it applies to.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Financials card reports payment, AGI, limit and premium rows per record but never separates cash-at-payment from receivables and shows no haircut with the pending balance it applies to; Results AC-05 (Medium) shows the 10% FSA receivable haircut is quoted but carried by no NAV bucket',
    );
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
  });

  test('Every deadline names its source, and conflicting deadline authorities are shown as both, never silently reconciled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Timeline card lists dated entries with a consequence but no source per deadline, and two disagreeing authorities are never shown side by side; Results AC-01 (High) shows the day-30 enrolment deadline is enforced while elections use the Sep 16-Dec 11 signup window',
    );
    await expect(
      office.getByText(/per program calendar|field office note/i).first(),
    ).toBeVisible();
  });

  test('Each stage (orientation, filing, spot check, closure, stacking, receivables) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk and its guided application are real...
    await expect(office.getByText('Program records').first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided application' }),
    ).toBeVisible();
    // ...but five of the six stages have no surface.
    test.fail(
      true,
      'gap: of the six stages only the generic application wizard exists - no FSA card, spot-check readiness, documents checklist, stacking map or receivables strip with an enabling action; Results stage 1-6 show each engine path exists and the dashboard is the missing layer',
    );
    await expect(
      office.getByRole('heading', { name: /spot-check readiness/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, program id or document id appears on the Programs desk; programs read by name and year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: program records are listed and detailed by raw record id in monospace (and hint rows print raw tool names), not read by name and year',
    );
    await expect(office.getByText(/by name and year/i).first()).toBeVisible();
  });

  test('Crop, acres and year are bounded, unit-labelled and defaulted (planted history, current program year); the reference text is bounded.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByRole('heading', { name: 'Program application' }),
    ).toBeVisible();
    // The acres input exists but is unbounded and has no planted default.
    await expect(office.getByLabel(/acres/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the guided application has only a program picker and an unbounded (min 0) acres input - no crop picker, no year, no planted-history default and no bounded reference field; Results stage 2 shows the engine already normalizes crop aliases, refuses other years and is idempotent for the same year/acres',
    );
    await expect(office.getByLabel(/year/i)).toBeVisible();
  });

  test('The wizard review shows filed versus planted, the tolerance with acres, and the payment estimate marker together before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByRole('heading', { name: 'Program application' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard review is a PreviewPanel of programPlan lines (program, status, acres, action, fee/deadline) - it never shows filed versus planted, the tolerance with acres or a payment estimate marker; Results AC-03 makes the planted side tautological when it falls back to base acres',
    );
    await expect(office.getByText(/payment estimate/i).first()).toBeVisible();
  });

  test('Filing ends in an in-dialog receipt with `Do another`, and the payment line distinguishes withheld from cancelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: filing ends by opening the raw action form - there is no in-dialog receipt with `Do another` and no payment line distinguishing withheld from cancelled; Results stage 3 shows a withholding notice is emitted once per crop/year and the payment posts once with a ledger once-key',
    );
    await expect(
      office.getByRole('button', { name: /Do another/i }),
    ).toBeVisible();
  });

  test('A conflicting election is disabled with its reason listed; a missing document refusal names the document.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no election control exists (no radio pair and no disabled conflicting program with a reason), and no document refusal names a missing document; Results stage 5 shows the engine already refuses ARC/PLC for the same crop and the election branch replaces a same-kind election',
    );
    await expect(office.getByText(/cannot both be elected/i).first()).toBeVisible();
  });

  test('An unavailable planted figure is worded, never shown as 0 acres.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the wizard never shows a planted figure at all, so neither a worded unavailable state nor a 0-acre fallback exists; Results AC-03 warns the current engine fallback is exactly 0 planted -> base acres',
    );
    await expect(office.getByText(/planted history unavailable/i).first()).toBeVisible();
  });

  test('The desk and wizard render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByRole('heading', { name: 'Program application' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: filing 200 acres against 182 planted shows the tolerance difference before payment day, and a withheld payment keeps its recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no filed-versus-planted tolerance comparison exists anywhere and a withheld payment has no recovery path - the desk shows neither; Results stage 3 verifies the 5% tolerance, over/under codes and zero-planted refusal in the engine, while AC-02/AC-03 weaken the evidence behind them',
    );
    await expect(office.getByText(/withheld/i).first()).toBeVisible();
    await expect(office.getByText(/recovery/i).first()).toBeVisible();
  });
});
