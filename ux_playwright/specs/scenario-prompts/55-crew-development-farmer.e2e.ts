import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Crew-development farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the People desk with the Worker record,
 * Training room, Roster board and Performance review; suggestion cards ("Maria
 * is 1 skill point from the herd specialty"); journal and inbox results.
 *
 * Analysis (Partially supported): the People desk already carries crew cards
 * with specialty, skill, fatigue, certifications, spend limit, exam attempts
 * and retry day, blocked capabilities with alternatives, withheld pay and
 * duties; a delegation board with four lanes; a certification ledger; coverage
 * gaps; a payroll board and employer obligations; and a guided task wizard that
 * refuses a worker below the task's minimum skill; but there are no performance
 * scores with sample sizes, no hire market, no spend-authority control, no
 * specialty assignment surface, no standing-duty round card and no season crew
 * page.
 *
 * Results (prompt_results/agent-readiness-v6/crew-development-farmer):
 * partially functional; findings 3 medium, 5 low - a machine specialist binds
 * harvest work with no named safety certificate (F-CW-01), a manual duty round
 * has no interval guard and can double-pay (F-CW-02), and hire-to-role charges
 * the hire then reports specialty failure with no rollback (F-CW-03).
 */
const prompt = loadPrompt('scenario-prompts/55-crew-development-farmer.md');

/** The farm office with the People desk open. */
async function peopleDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'People');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A specialty assignment is refused below the skill floor with the gap and the training link.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The roster and the training card are real surfaces, presently empty...
    await expect(office.getByText('Crew roster')).toBeVisible();
    await expect(office.getByText('Training & exams')).toBeVisible();
    // ...but no specialty assignment control exists. The report: "assignment
    // is the generic manage_workforce form, not a closed picker with floors."
    test.fail(
      true,
      'gap: no specialty assignment control exists, so a below-floor pick cannot be refused with the gap and a training link; F-CW-04 (Low): the SKILL_TOO_LOW rejection names no recovery tool although train_worker is the documented recovery, and the floors are 0.5 (milker, stockperson) / 0.6 (machine_operator, spray_hand, flower_cutter)',
    );
    await expect(office.getByText(/needs \d+, has \d+/i)).toBeVisible();
  });

  test('A failed exam is shown with its fee and retry date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The training card exists and honestly says there are no records...
    await expect(office.getByText('Training & exams')).toBeVisible();
    await expect(
      office.getByText('No certifications or exam records yet.'),
    ).toBeVisible();
    // ...but no exam result card with fee and retry date exists. The report:
    // "No exam result card with the fee spent and the retry date."
    test.fail(
      true,
      'gap: no exam result card exists - a failed exam never shows the fee spent or the retry date, only a retry day line when a worker record already carries one; stage 3: the exam posts its 6,000c fee on every attempt, a failure stamps a 7-day cooldown, and attempts are bounded at 12',
    );
    await expect(office.getByText(/retry day/i)).toBeVisible();
  });

  test('Spend authority is shown in dollars and checked at delegation with an approval path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The payroll board is a real surface, presently with nobody to pay...
    await expect(office.getByText('Payroll board')).toBeVisible();
    await expect(office.getByText('No workers to pay.')).toBeVisible();
    // ...but no spend-authority control or delegation approval path exists.
    // The report: "the limit is a text badge ... no approval path in the UI."
    test.fail(
      true,
      'gap: no spend-authority control exists - the limit is a read-only text badge, delegation never checks it in the UI, and there is no approval path above it; F-CW-06 (Low): APPROVAL_REQUIRED names no recovery path although the real recovery is manage_workforce action=spend_limit, and the limit is capped at MAX_SPEND_AUTHORITY_CENTS 10,000,000',
    );
    await expect(office.getByRole('slider', { name: /spend/i })).toBeVisible();
  });

  test('A standing duty shows its round, last completion and next due.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // Coverage gaps is a real, honest surface...
    await expect(office.getByText('Coverage gaps')).toBeVisible();
    await expect(office.getByText(/No coverage gaps/)).toBeVisible();
    // ...but no roster board shows a duty round with last/next dates. The
    // report: "no standing-duty round card with last/next."
    test.fail(
      true,
      'gap: no roster board shows a standing duty with its round, last completion and next due; F-CW-02 (Medium): the manual run_round reads neither lastDoneDay nor intervalDays, so repeating it in one day pays the task cost again and appends another completion',
    );
    await expect(
      office.getByRole('region', { name: 'Roster board' }),
    ).toBeVisible();
  });

  test('Quality, reliability and review discipline are shown separately with sample sizes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The certification ledger is real and empty...
    await expect(office.getByText('Certification ledger')).toBeVisible();
    await expect(office.getByText('No certifications on file.')).toBeVisible();
    // ...but no performance card separates the three scores. The report: "No
    // score card anywhere; only a per-task workQuality string."
    test.fail(
      true,
      'gap: no performance card - quality, reliability and review discipline are never shown separately with sample sizes; stage 6: the three scores do exist as separate persisted fields (performanceScore, reliabilityScoreFor, delegationQuality) with an EWMA weight of 0.2, so only the surface is missing',
    );
    await expect(office.getByText(/review discipline/i)).toBeVisible();
  });

  test('Withheld pay from a failed review appears on the payroll line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The payroll board exists...
    await expect(office.getByText('Payroll board')).toBeVisible();
    // ...but with no workers its table - including the Withheld column - is
    // not rendered at all.
    test.fail(
      true,
      'gap: there are no workers to pay, so the payroll table (which has a Withheld column) is not rendered and no withheld pay from a failed review can appear',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Withheld' }),
    ).toBeVisible();
  });

  test('Workers, courses, specialties and duties are pickers; no raw id or tool name appears on the People desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Crew roster')).toBeVisible();
    // No course or specialty picker exists, and worker records are addressed
    // by raw engine ids when they exist.
    test.fail(
      true,
      'gap: there is no course, specialty, duty or worker picker - the roster is a table of raw worker ids',
    );
    await expect(
      office.getByRole('combobox', { name: /^Course$/ }),
    ).toBeVisible();
  });

  test('Spend authority is a bounded dollar control with a worked example and a default from the current limit; delegation checks it and offers approval.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no dollar spend-authority control, no worked example sentence and no delegation approval offer',
    );
    await expect(office.getByText(/authorizes work up to/i)).toBeVisible();
  });

  test('A below-floor specialty is disabled with the gap and a training link in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Training & exams')).toBeVisible();
    test.fail(
      true,
      'gap: no specialty picker exists, so no below-floor option is listed disabled with its gap and a training link',
    );
    await expect(office.getByText(/train first|closest course/i)).toBeVisible();
  });

  test('Scores show value, sample size and "provisional" when thin, and a failed review\'s withheld pay appears on the payroll line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: no score card exists (no workers), and the payroll table with its Withheld column is absent, so provisional scores cannot be told from settled ones',
    );
    await expect(office.getByText(/provisional/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the spend-limit approval path.', async ({
    page,
  }) => {
    await startFarm(page);
    await peopleDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The desk fits and scans clean, but no delegation dialog checks a spend
    // limit, so there is no approval path to name.
    test.fail(
      true,
      'gap: no delegation dialog checks a spend limit, so there is no approval path to name',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Approval' }),
    ).toBeVisible();
  });
});
