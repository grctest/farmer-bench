import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Solo do-it-yourself farmer (no employees) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Day desk on the farmstead map with an
 * owner card, a work-order stack, a payable strip, a resume drawer, a rest
 * planner and a year ledger; suggestion cards that respect the no-hire rule;
 * journal and inbox lines for every pause and settlement.
 *
 * Analysis (Partially supported): owner hours, a sustainable-versus-hard
 * budget, a fatigue band and an unpaid-owner payroll row are real, and paused
 * orders already carry a resume window and auto-cancel clock, but there is no
 * Day desk, no rest planner, no resume-condition drawer, no Solo badge or
 * no-hire rule, and the season recap never puts hours worked beside profit.
 *
 * Results (prompt_results/agent-readiness-v6/solo-diy-farmer): partially
 * functional; findings 0 critical, 0 high, 2 medium, 2 low - the solo loop is
 * supported, but F-SOLO-01 leaves the 12-hour owner cap a readout with an 18h
 * Night ceiling, F-SOLO-02 never books sunk cost on cancellation and F-SOLO-03
 * returns a skippedDay object on a normal advance.
 */
const prompt = loadPrompt('scenario-prompts/04-solo-diy-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Owner hours, fatigue and rest debt are visible before the player commits to a job.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The owner card already publishes hours, the budget and a fatigue band.
    await expect(office.getByText("Owner's day", { exact: true })).toBeVisible();
    await expect(office.getByText(/owner hours used/)).toBeVisible();
    await expect(office.getByText(/sustainable/)).toBeVisible();
    await expect(office.getByText(/Workload/)).toBeVisible();
    test.fail(
      true,
      'gap: no rest debt is projected - workerReadiness carries hours, budget, overtime and fatigue but no recovery or debt field, and the card lives in the People desk, not a Day desk; F-SOLO-01 leaves the hour cap a readout, not a gate',
    );
    await expect(office.getByText(/rest debt/i)).toBeVisible();
  });

  test('A solo run never presents hiring as a required step; any crew hint is explained and dismissible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew hierarchy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the run carries no Solo badge and hire-worker stays a first-class action with a hint; there is no explained, dismissible crew note',
    );
    await expect(office.getByText(/solo/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /dismiss/i }),
    ).toBeVisible();
  });

  test('A paused order shows its reason, its conditions and a one-click resume path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    // The work-order desk is real, with an honest empty state.
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    await expect(
      page.getByText('No open work orders. Started orders appear here with their status.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: paused orders keep a resume window and auto-cancel clock, but there is no condition picker (weather, cash, day, field state) and no one-click resume drawer',
    );
    await expect(page.getByText(/paused/i)).toBeVisible();
  });

  test('A cancelled order shows its sunk cost in plain language.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the paused rail shows auto-cancel but no sunk inputs or cost, and the cancel receipt is the generic action receipt; F-SOLO-02 never books the sunk cost',
    );
    await expect(office.getByText(/sunk cost/i)).toBeVisible();
  });

  test('Advancing a day never silently skips queued work; skipped work is listed with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the day advance has no skipped-work list with a reason per order - the queue shows progress percent only; F-SOLO-03 returns a misleading skippedDay object on a normal full-day advance',
    );
    await expect(page.getByText(/skipped/i)).toBeVisible();
  });

  test('The year ledger separates cash profit from owner hours worked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has money and decision categories but no owner-hours section, so cash profit and hours worked are never put side by side',
    );
    await expect(office.getByText(/owner hours/i)).toBeVisible();
  });

  test('Any hours figure the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/owner hours used/)).toBeVisible();
    test.fail(
      true,
      'gap: hours readouts have no honest "unavailable" state - the owner card invents a 0 used hours when the ring is absent instead of saying the engine did not publish it',
    );
    await expect(office.getByText(/unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Day desk; orders, fields and machines are pickers labelled by task, crop and condition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no Day desk, and orders, fields and machines are not pickers labelled by task, crop and condition - work order ids are printed in monospace',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/work order/i).first()).toBeVisible();
  });

  test('Every hours, cash and rest figure is bounded, unit-labelled and defaulted where safe; future-day hours are marked as estimates and actual hours appear afterward.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/h sustainable/)).toBeVisible();
    test.fail(
      true,
      'gap: future-day hours are not tagged as estimates and settled actual hours are not shown after the day - only the sustainable/hard badges distinguish budget from cap',
    );
    await expect(office.getByText(/estimated/i)).toBeVisible();
  });

  test('The solo-fit preview shows the full deal - hours, fatigue after, cost, completion day, slipped jobs - before Start, and the action ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: starting an order opens the generic form with cost and rounds left - there is no solo-fit preview with hours needed versus left, fatigue after, completion day or slipped jobs, and no in-dialog receipt; F-SOLO-01 means the hours cap cannot actually refuse the start',
    );
    await expect(page.getByText(/fatigue after/i)).toBeVisible();
    await expect(page.getByText(/slip/i).first()).toBeVisible();
  });

  test('With the preview open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no solo-fit preview dialog to open, keyboard-complete or render at 360 px',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/solo-fit/i)).toBeVisible();
  });

  test('A test names the no-hire rule: a solo run never renders a hire button, and any crew hint is dismissible and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the run is not solo by default - hire-worker still renders with a hint and no dismissible crew note explains the trade-off',
    );
    await expect(page.getByText(/solo run|solo badge/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /hire/i })).toHaveCount(0);
  });
});
