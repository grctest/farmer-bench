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
 *
 * Analysis (Partially supported): the herd page already shows a Herd work card
 * with fridge temperature, excursion count, vaccine efficacy, open sessions
 * and drench resistance, and its Health tab gathers withdrawal clocks, mineral
 * safety, alerts and the sale gate, while Manual offers
 * schedule_health_programme, run_herd_diagnostic and husbandry vaccinate; but
 * there is no Health Programme screen, no due/overdue list, no diagnostic band
 * result surface, no vaccine inventory or cold-chain log, no coverage card and
 * no season reconciliation.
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
    // Open herd-work sessions list kind, herd, day and cost...
    const sessions = office.getByText(/No open herd-work sessions|day \d+ · year/);
    if (await sessions.first().isVisible().catch(() => false)) {
      await expect(sessions.first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: there is no due-task list with due, overdue and completed states - sessions are a flat list with no countdown, sort or per-row action',
    );
    const due = office.getByRole('region', { name: 'Due tasks' });
    await expect(due).toBeVisible();
    await expect(due.getByText(/overdue/i).first()).toBeVisible();
    await expect(due.getByText(/completed/i).first()).toBeVisible();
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
      'gap: there is no diagnostics tab or result band - run_herd_diagnostic is a tool call and its result has no surface, let alone a band with a confidence word',
    );
    const diagnostics = office.getByRole('region', { name: 'Diagnostics' });
    await expect(diagnostics).toBeVisible();
    await expect(diagnostics.getByText(/band/i).first()).toBeVisible();
    await expect(diagnostics.getByText(/confidence|uncertainty/i).first()).toBeVisible();
  });

  test('Vaccine efficacy and coverage are shown separately from task completion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Efficacy is published on the herd work card today...
    const efficacy = office.getByText(/Vaccine efficacy \d+%/);
    if (await efficacy.isVisible().catch(() => false)) {
      await expect(efficacy).toBeVisible();
    }
    test.fail(
      true,
      'gap: vaccine efficacy is one badge and coverage is not shown at all, so neither can be separated from task completion on the board',
    );
    await expect(office.getByText(/coverage \d+%/i).first()).toBeVisible();
  });

  test('The fridge card shows temperature, excursion time, efficacy and the power action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Temperature and an excursion count are real badges...
    const fridge = office.getByText(/Fridge \d+ °C/);
    if (await fridge.isVisible().catch(() => false)) {
      await expect(fridge).toBeVisible();
      await expect(office.getByText(/Excursions \d+/)).toBeVisible();
    }
    test.fail(
      true,
      'gap: the card has a temperature and an excursion count, but no excursion minutes, no efficacy decay history and no service-power action',
    );
    const cold = office.getByRole('region', { name: 'Cold chain' });
    await expect(cold).toBeVisible();
    await expect(cold.getByText(/minutes above range|excursion minutes/i)).toBeVisible();
    await expect(cold.getByRole('button', { name: /service power/i })).toBeVisible();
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
      'gap: no vaccine choice is surfaced, so a mismatch cannot be refused with the right vaccine named - husbandry vaccinate is a schema form',
    );
    await expect(office.getByText(/does not match/i)).toBeVisible();
    await expect(office.getByText(/use .* vaccine/i).first()).toBeVisible();
  });

  test('Quarantine and sale gates are visible and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    // The herd page really does render the ordered sale gate with its checks...
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    await expect(office.getByText(/Checks run in engine order/i)).toBeVisible();
    // ...but no quarantine state is shown or explained anywhere on the header.
    test.fail(
      true,
      'gap: the sale gate is shown, but there is no quarantine chip or explanation on the herd header - quarantine appears only inside the gate',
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
      'gap: there is no coverage card, so nothing states whether coverage gates infection risk or sale eligibility - farm-wide and per-herd coverage are never shown',
    );
    const coverage = office.getByRole('region', { name: 'Coverage' });
    await expect(coverage).toBeVisible();
    await expect(coverage.getByText(/infection risk/i)).toBeVisible();
    await expect(coverage.getByText(/not .*sale|does not affect sale/i)).toBeVisible();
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
      'gap: there is no schedule form with a bounded interval or sample count, and no due-date preview - schedule_health_programme is a schema form',
    );
    await expect(office.getByRole('spinbutton', { name: /interval/i })).toBeVisible();
    await expect(office.getByText(/next due/i).first()).toBeVisible();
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
      'gap: there is no fridge reading source at all - the badge always shows a number, so an absent reading cannot be distinguished from zero excursions',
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
      'gap: the herd board shows no task completion, efficacy, coverage or fridge chip together - efficacy is elsewhere and coverage is absent',
    );
    await expect(office.getByText(/efficacy/i).first()).toBeVisible();
    await expect(office.getByText(/task completed/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the duplicate-dose exclusion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: no vaccination dialog exists, so no duplicate-dose exclusion can be named',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/already covered|duplicate dose/i),
    ).toBeVisible();
  });
});
