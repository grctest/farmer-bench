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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Programs desk has no claim map assigning a single owning program per logged action',
    );
    await expect(office.getByText(/claim map/i)).toBeVisible();
  });

  test('A stale or hand-built evidence record is refused with a reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no stale or hand-built evidence refusal with a reason and next action is rendered',
    );
    await expect(office.getByText(/stale/i)).toBeVisible();
  });

  test('A program-year pays at most once, and the receipt shows the settled number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no program-year payment receipt and no already-paid refusal',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no permanence ledger shows a reversal clawback posted against the reserve',
    );
    await expect(office.getByText(/clawback/i)).toBeVisible();
  });

  test('Re-enrollment starts a fresh year without carrying the previous payment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no re-enrollment card that starts a fresh program-year with the old receipt archived',
    );
    await expect(office.getByText(/re-enroll/i)).toBeVisible();
  });

  test('Estimates and settled credits are visually distinct everywhere.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: estimated credit ranges and settled receipts are not visually distinguished on the desk',
    );
    await expect(office.getByText(/estimated range/i)).toBeVisible();
  });

  test('Any credit value the engine cannot publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: credit readouts have no honest "unavailable" state for a value the engine cannot publish',
    );
    await expect(office.getByText(/unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Credits desk; programs, fields and program-years are pickers labelled by name, crop and year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Credits desk, and programs, fields and program-years are not pickers labelled by name, crop and year',
    );
    await expect(office.getByText(/program year/i).first()).toBeVisible();
  });

  test('Every number (credits, acres, reserve, price basis, payment) is bounded, unit-labelled and marked estimate or settled; a missing estimate says "not estimated yet", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no verification wizard with a deal preview and an in-dialog receipt',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no claim map enforces one owner per action and no program-year payment guard is shown',
    );
    await expect(office.getByText(/already claimed by/i)).toBeVisible();
    await expect(office.getByText(/cannot pay twice|already been paid/i)).toBeVisible();
  });
});
