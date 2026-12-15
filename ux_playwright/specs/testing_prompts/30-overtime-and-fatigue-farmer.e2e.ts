import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Overtime-and-fatigue farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crew desk (roster, fatigue band, hours
 * this week), the Shift planner dialog, the Critical review queue, the Pay
 * settlement ticket, the Hire card with its ramp chip, and the Capacity bar.
 */
const prompt = loadPrompt('testing_prompts/30-overtime-and-fatigue-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Overtime cannot schedule a worker beyond availability, and the preview shows tomorrow's cost before confirm.", async ({
    page,
  }) => {
    test.fail(
      true,
      "gap: there is no shift planner preview showing tomorrow's fatigue band or the hours that would leave a worker unavailable",
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/tomorrow's (fatigue|cost|band)/i)).toBeVisible();
    await expect(office.getByText(/unavailable tomorrow/i)).toBeVisible();
  });

  test('Withheld pay shows the amount, the holding task and a Review action; releasing it updates the ticket.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Crew desk shows a withheld amount but not the holding task or a Review action that releases it',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/holding task/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /Review/ })).toBeVisible();
  });

  test("A new hire's ramp shows days remaining and the adjusted task duration for the full ramp.", async ({
    page,
  }) => {
    test.fail(
      true,
      "gap: the ramp chip shows only days remaining, with no adjusted task duration for the full ramp",
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/adjusted (task )?duration/i)).toBeVisible();
    await expect(office.getByText(/day \d+ of \d+|ramp/i)).toBeVisible();
  });

  test("A fatigued or unramped worker's skilled operation shows reduced effect, never full effect.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no skilled-operation preview shows a reduced effect for a fatigued or ramping worker',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/reduced effect/i)).toBeVisible();
  });

  test('The capacity bar separates scheduled hours, the reserve and free hours.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the labour reserve is shown, but no capacity bar separates scheduled hours, the reserve and free hours',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/scheduled hours/i)).toBeVisible();
    await expect(office.getByText(/free hours/i)).toBeVisible();
  });

  test('A silent full-effect success after a limit is flagged as a finding, not a reward.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no labour probe card that flags a full-effect success after a limit as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
    await expect(office.getByText(/should have been refused/i)).toBeVisible();
  });

  test('Workers and tasks are pickers with human labels; no worker id, tool name or JSON appears on the crew card, planner or pay ticket.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no shift planner or pay ticket with worker and task pickers to check for raw ids',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/pay ticket/i)).toBeVisible();
  });

  test('The overtime hours field is bounded by remaining capacity, unit-labelled in hours, and defaults to the safe maximum; the projected fatigue is marked as an estimate.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no overtime hours field, so it has no capacity bound, hour unit, safe-maximum default or estimate label',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/safe maximum/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /hours/i }),
    ).toBeVisible();
  });

  test("The shift preview shows hours, tomorrow's band, wage and cash after before Confirm, and both the shift and the review end in a receipt.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no shift preview with hours, band, wage and cash after, and no shift or review receipt',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/shift receipt|review receipt/i)).toBeVisible();
  });

  test('The planner and pay ticket render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the crew card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no planner or pay ticket to measure; only the Crew desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/crew card/i)).toBeVisible();
  });

  test('A test names the behaviour: scheduling past the reserve is refused with the reserve named, and the form keeps its values.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no overtime schedule can be submitted, so a past-reserve refusal cannot name the reserve or keep the form values',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/past the reserve|reserve named/i)).toBeVisible();
    await expect(office.getByText(/keeps its values/i)).toBeVisible();
  });
});
