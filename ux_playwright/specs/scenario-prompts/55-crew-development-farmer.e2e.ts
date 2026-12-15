import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Crew-development farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the People desk with the Worker record,
 * Training room, Roster board and Performance review; suggestion cards ("Maria
 * is 1 skill point from the herd specialty"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/55-crew-development-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A specialty assignment is refused below the skill floor with the gap and the training link.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: no specialty assignment control exists, so a below-floor pick cannot be refused with the gap and a training link',
    );
    await expect(office.getByText(/needs \d+, has \d+/i)).toBeVisible();
  });

  test('A failed exam is shown with its fee and retry date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The training card exists and honestly says there are no records...
    await expect(office.getByText('Training & exams')).toBeVisible();
    await expect(
      office.getByText('No certifications or exam records yet.'),
    ).toBeVisible();
    // ...but with no crew there is no exam result, fee or retry date.
    test.fail(
      true,
      'gap: a fresh farm has no crew, so no exam result card exists - the training card only shows a retry day when a worker record already carries one',
    );
    await expect(office.getByText(/retry day/i)).toBeVisible();
  });

  test('Spend authority is shown in dollars and checked at delegation with an approval path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no spend-authority control or delegation limit check with an approval path',
    );
    await expect(office.getByRole('slider', { name: /spend/i })).toBeVisible();
  });

  test('A standing duty shows its round, last completion and next due.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no roster board showing a duty round with last-completed and next-due dates',
    );
    await expect(office.getByRole('region', { name: 'Roster board' })).toBeVisible();
  });

  test('Quality, reliability and review discipline are shown separately with sample sizes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no performance card with quality, reliability and review discipline as separate scores with sample sizes',
    );
    await expect(office.getByText(/review discipline/i)).toBeVisible();
  });

  test('Withheld pay from a failed review appears on the payroll line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: there are no workers to pay, so the payroll table (which does have a Withheld column) is not rendered at all',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Withheld' }),
    ).toBeVisible();
  });

  test('Workers, courses, specialties and duties are pickers; no raw id or tool name appears on the People desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no course or specialty picker, and worker records are addressed by raw engine ids',
    );
    await expect(
      office.getByRole('combobox', { name: /^Course$/ }),
    ).toBeVisible();
  });

  test('Spend authority is a bounded dollar control with a worked example and a default from the current limit; delegation checks it and offers approval.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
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
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: no specialty picker exists, so no below-floor option is listed disabled with its gap and a training link',
    );
    await expect(
      office.getByText(/train first|closest course/i),
    ).toBeVisible();
  });

  test('Scores show value, sample size and "provisional" when thin, and a failed review\'s withheld pay appears on the payroll line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: no score card exists (no workers), and the payroll table with its Withheld column is absent',
    );
    await expect(office.getByText(/provisional/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the spend-limit approval path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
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
