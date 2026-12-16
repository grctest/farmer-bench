import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Worker illness and reassignment - gameplay UX prompt
 *
 * Where it appears (Guided Farm): People desk (crew roster with status chips),
 * the Work orders queue (assignment drawer), the day recap notice when a hand
 * falls ill, and the reassign suggestion card.
 *
 * Analysis (Partially supported): the People desk shows ill hands with a
 * status chip, coverage gaps and reassignment hints, and the raw assignment
 * pickers group and disable unavailable workers, but the return day is never
 * published, the guided chore wizard still lets a sick hand be picked, and
 * there is no reassignment preview, absence record or recovery notice.
 *
 * Results (prompt_results/testing-readiness/worker-illness-reassignment-farmer):
 * guarded for the seeded onset, bounded 2-4 day absence, availability exclusion,
 * reassignment and Night recovery; F1 (Low) shows illness reuses
 * OPERATOR_EXHAUSTED and advertises rest_worker, which cannot cure it, and F2
 * (Low) shows delegate_work_order ignores supervisor illness.
 */
const prompt = loadPrompt('testing_prompts/04-worker-illness-reassignment-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A fixed seed produces the same onset and the same return day on replay.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'illness-replay' });
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: onset and duration are engine-side only - observation publishes just ill: true, so no return day appears for a replay to reproduce; Results stage 1 confirms the onset and duration draws are seeded and deterministic by construction (2 + floor(draw x duration) days)',
    );
    await expect(page.getByText(/return day/i).first()).toBeVisible();
  });

  test('Assigning to an ill hand is refused and leaves the order unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the generic worker select disables unavailable hands, but the guided chore wizard lists them as ordinary buttons and defaults to workers[0] - a sick hand can still be picked, and no refusal names who is unavailable or until when; Results stage 3 verifies the engine refuses with the order unchanged, and F1 (Low) shows the code is OPERATOR_EXHAUSTED with a misleading rest_worker remedy',
    );
    await expect(page.getByText(/sick until day \d+/i).first()).toBeVisible();
  });

  test('Reassignment moves the order once: one completion, one wage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: delegate_work_order exists but its dialog has no carried-over progress, wage before/after, new finish day or "nothing is duplicated" statement, and no receipt repeats them; Results stage 3 verifies a valid reassignment rebinds once and appends one operations-log entry',
    );
    await expect(page.getByText(/one completion/i).first()).toBeVisible();
  });

  test('Recovery restores availability on the stated day and updates the notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Night pass clears illness, but no recovery notice or journal entry says the hand is back, and the return day is not on the wire to restore against; Results stage 4 verifies the Night pass is the only recovery authority and is clock-driven',
    );
    await expect(page.getByText(/recovery notice|is back/i).first()).toBeVisible();
  });

  test('Any disagreement between status, history and notices is surfaced, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: coverage gaps and hints read records, but nothing compares the worker status with the order history and notices, and no inconsistency banner is rendered; Results stage 5 verifies the illness field, WORKER_ILLNESS notice and a 1..4 day invariant agree in state',
    );
    await expect(page.getByText(/inconsisten|disagree/i).first()).toBeVisible();
  });

  test('No worker id, order id or tool name appears on the roster or drawer; hands and orders are picked by name and summary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: work-order rows print raw ids in monospace, the People reassignment hint shows a raw task id, and no assignment drawer picks a hand by name or an order by its plain-word summary',
    );
    await expect(
      page.getByRole('combobox', { name: /worker|hand|order/i }).first(),
    ).toBeVisible();
  });

  test('The reassign preview shows carried-over progress, the wage before/after with its pay period, and the new finish day before the confirm; the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no reassign preview, so carried-over progress, wage before/after with a pay period and the new finish day are never shown or repeated on a receipt',
    );
    await expect(page.getByText(/progress carries over/i).first()).toBeVisible();
  });

  test('Sick hands are disabled in place with a visible reason and return day, and the default replacement is never a disabled option.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the grouped select keeps a sick hand visible but the reason is just "ill" and there is no return day; the guided wizard can default to the sick hand; Results F1 (Low) confirms the misleading remedy and F2 lets an ill foreman supervise a delegation',
    );
    await expect(page.getByText(/sick until day \d+/i).first()).toBeVisible();
  });

  test('The 360 px drawer is a one-column bottom sheet with no horizontal overflow and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no assignment drawer to measure at 360 px or scan with axe - the work orders and workforce panels render inline in the tray',
    );
    await expect(page.getByText(/bottom sheet/i).first()).toBeVisible();
  });
});
