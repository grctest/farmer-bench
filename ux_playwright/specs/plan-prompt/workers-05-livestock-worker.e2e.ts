import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Livestock worker - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Crew panel → Livestock hands, the barn/herd
 * card, the duty roster sheet, welfare alerts and the daily journal.
 *
 * Analysis (Partially supported): livestock hands can be hired, chores show on
 * the herd board with bedding age and care-due chips, and night exposure is
 * counted on the worker card, but there is no duty roster grid, no night-work
 * disclosure at assignment, no attendance result on a duty, and no barn card
 * that states the seven-day bedding threshold before welfare slides.
 *
 * Results (prompt_results/entity-readiness/workers/livestock-worker): overall
 * partially functional; findings 0 critical, 1 high, 3 medium, 8 low - the
 * Night standing-duty round bypasses care-task cost and settlement (LW-01),
 * duty hours escape the daily band (LW-03) and duties cannot be cancelled
 * (LW-02).
 */
const prompt = loadPrompt('plan-prompt/workers-05-livestock-worker.md');

/** Open the Farm office on the People desk. */
async function openPeople(page: Page) {
  await startFarm(page);
  await openOffice(page, 'People');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Tasks & duties')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can set a daily feed duty and see it executed on the duty timeline without reading JSON.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Tasks & duties')).toBeVisible();
    test.fail(
      true,
      'gap: duties are flat list rows with status fields only - there is no add-duty form for a daily feed and no duty timeline showing it executed; results: LW-01 - the Night round records care without posting the task cost or running the husbandry settlement (a daily vet duty skips its 15,000¢ fee yet still adds +5 health)',
    );
    await expect(office.getByText('Duty timeline')).toBeVisible();
  });

  test('Duty status (present, late, no-show) is always visible and consequential.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: attendance is a task field on a delegation card, and duty rows render only status-like fields - no present/late/no-show pill is shown on a duty with its consequence; results: a no_show docks a full day of pay, morale -5 and reliability -0.05, and a late docks half pay, morale -2 and reliability -0.02 (stage-2)',
    );
    await expect(office.getByText(/No one showed up/)).toBeVisible();
  });

  test('Bedding age is shown with the seven-day welfare threshold before it causes a loss.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: bedding is only a `Bedding Nd` chip that turns destructive past 7 on the herd board - the threshold is never stated as a sentence and there is no refresh verb; results: stale bedding adds a 0.25 health penalty per day and drops litter welfare to 3/10 (stage-2)',
    );
    await expect(office.getByText(/welfare (starts )?drop/i)).toBeVisible();
  });

  test('Night work is disclosed at assignment time and followed by a rest recommendation.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: the worker card only counts past night exposure - the assignment wizard shows no moon tag and no tomorrow-rest hint when night_check or lambing_watch is chosen; results: each night exposure adds 5 fatigue against 12 recovery, and the 1.25x night premium is applied whenever the chore kind is assigned, with no phase check (LW-04)',
    );
    await expect(office.getByText(/night work.*rest/i)).toBeVisible();
  });

  test('Missed chores stay on screen with a one-click path to cover them.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: a missed chore is a `Care due` / `Neglected` badge with no welfare or money consequence line and no one-click Cover action; results: a blocked assignee records DUTY_UNAVAILABLE plus a no_show each interval, and duties cannot be cancelled (LW-02)',
    );
    await expect(
      office.getByRole('button', { name: /Cover (now|chore)/ }),
    ).toBeVisible();
  });

  test('The player never sees a chore marked done that did not happen.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    // The delegation board already separates its lanes.
    await expect(office.getByRole('region', { name: 'Queued lane' })).toBeVisible();
    test.fail(
      true,
      'gap: no chore carries a done/late/missed/upcoming pill at all, so a no-show cannot be told apart from a done cell; results: LW-01 lets a failed vaccinate duty still raise health (the Night round has no failure branch)',
    );
    await expect(office.getByText('missed', { exact: true })).toBeVisible();
  });

  test('Night work is a text tag with the rest hint at assignment, and the roster preview shows days, hours, cost and night-work count before saving.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: there is no roster grid and no add-duty preview with days, hours, cost and a night-work count before saving; results: duty hours are combined with order hours by max, not sum, and can exceed the 1.5x shift band (LW-03)',
    );
    await expect(office.getByText(/night-work count/i)).toBeVisible();
  });

  test('A barn with no bedding record reads `No bedding record`, never 0 days, and an unattempted chore is never a blank or done cell.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no barn card or roster grid exists, so there is no bedding-record state and no unattempted cell to inspect',
    );
    await expect(office.getByText('No bedding record')).toBeVisible();
  });

  test('Saving a duty ends in a receipt with the saved rows, weekly hours and cost.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no add-duty form with a preview exists, so saving cannot produce a receipt with the saved rows, weekly hours and cost; results: the duty write persists one record per task+herd (MAX_STANDING_DUTIES = 16, interval 1-30 days) but exposes no cancel',
    );
    await expect(office.getByText(/weekly hours/i)).toBeVisible();
  });

  test('Roster sheet and barn card are axe clean, keyboard-complete (arrow keys, Escape), and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openPeople(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no roster sheet or barn card; the duty records are a section of the office dialog with no grid keyboard path',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('region', { name: /Duty roster/ })).toBeVisible();
  });

  test('A test names the behaviour: a missed chore keeps its alert and consequence, and a no-show never marks done.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no chore is ever attempted, missed or no-shown, so neither the alert with its welfare/money consequence nor the never-done rule can be observed; results: duty completions are not structurally validated (LW-12) and the departed-assignee no-show loop is invisible in the worker view (LW-02)',
    );
    await expect(office.getByText(/No one showed up/)).toBeVisible();
  });
});
