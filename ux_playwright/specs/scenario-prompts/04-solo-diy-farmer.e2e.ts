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
 * Solo do-it-yourself farmer (no employees) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Day desk on the farmstead map with an
 * owner card, a work-order stack, a payable strip, a resume drawer, a rest
 * planner and a year ledger; suggestion cards that respect the no-hire rule;
 * journal and inbox lines for every pause and settlement.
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the People desk has no owner card showing hours left, fatigue band and rest debt before a job is started',
    );
    await expect(office.getByText(/fatigue/i)).toBeVisible();
    await expect(office.getByText(/rest debt/i)).toBeVisible();
  });

  test('A solo run never presents hiring as a required step; any crew hint is explained and dismissible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the run carries no Solo badge and the crew hint to hire is not shown as an explained, dismissible note',
    );
    await expect(office.getByText(/solo/i)).toBeVisible();
  });

  test('A paused order shows its reason, its conditions and a one-click resume path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no resume drawer with a paused order, its reason and conditions, and a one-click resume',
    );
    await expect(office.getByText(/paused/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /resume/i })).toBeVisible();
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
      'gap: no cancelled-order card states the sunk cost in plain language',
    );
    await expect(office.getByText(/sunk cost/i)).toBeVisible();
  });

  test('Advancing a day never silently skips queued work; skipped work is listed with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the day advance has no skipped-work list with a reason per order',
    );
    await expect(office.getByText(/skipped/i)).toBeVisible();
  });

  test('The year ledger separates cash profit from owner hours worked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no year ledger that puts cash profit beside owner hours worked',
    );
    await expect(office.getByText(/owner hours/i)).toBeVisible();
  });

  test('Any hours figure the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: hours readouts have no honest "unavailable" state for a value the engine does not publish',
    );
    await expect(office.getByText(/unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Day desk; orders, fields and machines are pickers labelled by task, crop and condition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the Day desk does not exist, and orders, fields and machines are not pickers labelled by task, crop and condition',
    );
    await expect(office.getByText(/work order/i).first()).toBeVisible();
  });

  test('Every hours, cash and rest figure is bounded, unit-labelled and defaulted where safe; future-day hours are marked as estimates and actual hours appear afterward.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: future-day hours are not tagged as estimates and settled actual hours are not shown after the day',
    );
    await expect(office.getByText(/estimated/i)).toBeVisible();
  });

  test('The solo-fit preview shows the full deal - hours, fatigue after, cost, completion day, slipped jobs - before Start, and the action ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no solo-fit preview with hours, fatigue after, cost, completion day and slipped jobs, and no in-dialog receipt',
    );
    await expect(office.getByText(/fatigue after/i)).toBeVisible();
    await expect(office.getByText(/slip/i).first()).toBeVisible();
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
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the run is not solo by default, so a hire control still renders and no dismissible crew note is shown',
    );
    await expect(office.getByText(/solo run|solo badge/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /hire/i }),
    ).toHaveCount(0);
  });
});
