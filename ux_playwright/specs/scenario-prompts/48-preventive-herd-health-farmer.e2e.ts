import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Preventive herd-health farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Herd Health card on the farmstead map; a
 * Health Programme screen with Today, Schedule, Diagnostics, Vaccines, Cold
 * chain, Coverage and History tabs; a due-task badge on the cattle card;
 * suggestion cards ("Vaccine fridge at 12 C for 40 minutes - check power");
 * journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/48-preventive-herd-health-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A due task is distinguishable from an overdue one and from a completed one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no due-task list with due, overdue and completed states - species chores only show a due count and a due day',
    );
    await expect(office.getByRole('region', { name: 'Due tasks' })).toBeVisible();
  });

  test('A diagnostic result is presented as a band with its uncertainty, not a certainty.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no diagnostics tab or result band - a diagnostic action only exists as a tool call',
    );
    await expect(office.getByRole('region', { name: 'Diagnostics' })).toBeVisible();
  });

  test('Vaccine efficacy and coverage are shown separately from task completion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: neither vaccine efficacy nor coverage is shown on the herd board, so they cannot be separated from task completion',
    );
    await expect(office.getByText(/coverage/i)).toBeVisible();
  });

  test('The fridge card shows temperature, excursion time, efficacy and the power action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no fridge card with a temperature, excursion minutes, efficacy and a service-power action on the Animals desk',
    );
    await expect(office.getByRole('region', { name: 'Cold chain' })).toBeVisible();
  });

  test('A vaccine mismatch is refused with the right vaccine named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no vaccine choice is surfaced, so a mismatch cannot be refused with the right vaccine named',
    );
    await expect(office.getByText(/does not match/i)).toBeVisible();
  });

  test('Quarantine and sale gates are visible and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Herd page' }).click();
    // The herd page really does render the ordered sale gate with its checks...
    await expect(office.getByRole('region', { name: 'Sale gate' })).toBeVisible();
    await expect(
      office.getByText(/Checks run in engine order/i),
    ).toBeVisible();
    // ...but no quarantine state is shown or explained anywhere on the header.
    test.fail(
      true,
      'gap: the sale gate is shown, but there is no quarantine chip or explanation on the herd header',
    );
    await expect(office.getByRole('region', { name: 'Quarantine' })).toBeVisible();
  });

  test('The coverage card states what coverage does and does not affect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage card, so nothing states whether coverage gates infection risk or sale eligibility',
    );
    await expect(office.getByRole('region', { name: 'Coverage' })).toBeVisible();
  });

  test('Herds, vaccines and task kinds are pickers; no raw id or tool name appears on the health screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no health screen with herd, vaccine or task-kind pickers; vaccines and tasks are addressed by raw engine ids',
    );
    await expect(office.getByRole('combobox', { name: /vaccine/i })).toBeVisible();
  });

  test('Interval and sample counts are bounded, unit-labelled and defaulted, and the due-date preview updates before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no schedule form with a bounded interval or sample count, and no due-date preview',
    );
    await expect(office.getByRole('spinbutton', { name: /interval/i })).toBeVisible();
  });

  test('A missing fridge reading shows "not measured", never a zero-excursion reading.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no fridge reading at all, so an absent reading cannot be distinguished from zero excursions',
    );
    await expect(office.getByText(/not measured/i)).toBeVisible();
  });

  test('Efficacy and coverage are shown separately from "task completed", with the fridge chip on the same card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd board shows no task completion, efficacy, coverage or fridge chip, let alone the four together on one card',
    );
    await expect(office.getByText(/efficacy/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the duplicate-dose exclusion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no vaccination dialog exists, so no duplicate-dose exclusion can be named',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/already covered|duplicate dose/i),
    ).toBeVisible();
  });
});
