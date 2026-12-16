import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Ecosystem-credit stacking farmer (credits as the enterprise) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Credits desk on the farmstead map with
 * three program cards, a claim map, an evidence timeline, a verification
 * wizard, a permanence ledger and a payment receipt; suggestion cards; journal
 * and inbox lines for every verification and clawback.
 *
 * Analysis (Partially supported): ecosystem records reach the Programs and
 * Certification desks, a `Settle ecosystem credits` action exists, and
 * easement clawback previews are already projected, but there is no Credits
 * desk, claim map, evidence timeline, verification wizard, permanence ledger or
 * credit payment receipt.
 *
 * Results (prompt_results/agent-readiness-v6/ecosystem-credit-stacking-farmer):
 * partially functional; findings 0 critical, 0 high, 2 medium, 2 low - the
 * three programs, once-per-program-year payment and permanence clawback are
 * real, but EC-01 lets annual enrollment skip the duplicate/stacking guards,
 * EC-02 leaves practice evidence unbound to its year, EC-03 keys a conflict on
 * the start year only and EC-04 cancels nothing while returning OK; F101-01 is
 * resolved.
 */
const prompt = loadPrompt('scenario-prompts/101-ecosystem-credit-stacking-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The claim map shows a single owning program for every logged action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no component reads a program owner for a practice - the claim map is absent, so one action = one program is only taught by a refusal after the fact; EC-01 lets the annual enrollment path skip the duplicate and stacking guards, and EC-03 keys conflicts on the start year only',
    );
    await expect(office.getByText(/claim map/i)).toBeVisible();
  });

  test('A stale or hand-built evidence record is refused with a reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: evidence is not first-class - the program timeline shows deadlines and consequences, not dated evidence rows with complete/missing/stale state and an age chip; EC-02 shows practice evidence is not bound to its year',
    );
    await expect(office.getByText(/stale/i)).toBeVisible();
  });

  test('A program-year pays at most once, and the receipt shows the settled number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: program-year is not a UI concept - there is no payment receipt with settled lines and no already-paid refusal',
    );
    await expect(office.getByText(/settled/i).first()).toBeVisible();
    await expect(office.getByText(/already been paid/i)).toBeVisible();
  });

  test('A reversal posts a visible clawback against the permanence reserve.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: permanence is invisible - the clawback projection exists for easements but no component reads it and there is no reserve ledger for credits; the engine permanence clawback itself posts a real fine',
    );
    await expect(office.getByText(/clawback/i)).toBeVisible();
  });

  test('Re-enrollment starts a fresh year without carrying the previous payment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: re-enrolling means the generic application form - no program card resets to a fresh year with the old receipt archived; EC-04 shows cancelling a non-verified enrollment returns OK but cancels nothing',
    );
    await expect(office.getByText(/re-enroll/i)).toBeVisible();
  });

  test('Estimates and settled credits are visually distinct everywhere.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: sales.ecosystem is untyped and dumped as a generic engine slice - no credit surface exists, so estimate and settled markers cannot be shown',
    );
    await expect(office.getByText(/estimated range/i)).toBeVisible();
  });

  test('Any credit value the engine cannot publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: credit readouts have no honest "unavailable" state because no credit readout has been built',
    );
    await expect(office.getByText(/unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Credits desk; programs, fields and program-years are pickers labelled by name, crop and year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no Credits desk, and programs, fields and program-years are not pickers labelled by name, crop and year',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/program year/i).first()).toBeVisible();
  });

  test('Every number (credits, acres, reserve, price basis, payment) is bounded, unit-labelled and marked estimate or settled; a missing estimate says "not estimated yet", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no credit, acre or reserve number is marked estimate or settled, and a missing estimate is not distinguished from $0',
    );
    await expect(office.getByText(/not estimated yet/i)).toBeVisible();
  });

  test('The verification wizard shows the deal - program-year, cited records, estimate range, permanence window - before submit, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: Settle ecosystem credits is a generic action with Field and Credit record inputs - no wizard reviews the cited records, the estimate range or the permanence window, and no credit receipt exists',
    );
    await expect(office.getByText(/permanence window/i)).toBeVisible();
  });

  test('With the verification wizard open: axe is clean for serious/critical violations, the claim map is keyboard-navigable, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the verification wizard needs an enrollment, and a fresh farm has none; there is no claim map to navigate',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /verification/i })).toBeVisible();
  });

  test('A test names the stacking rule: one logged action has exactly one owning program, and a program-year cannot pay twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no claim map enforces one owner per action and no program-year payment guard is shown',
    );
    await expect(office.getByText(/already claimed by/i)).toBeVisible();
    await expect(office.getByText(/cannot pay twice|already been paid/i)).toBeVisible();
  });
});
