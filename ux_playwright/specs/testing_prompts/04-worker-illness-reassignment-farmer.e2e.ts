import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Worker illness and reassignment - gameplay UX prompt
 *
 * Where it appears (Guided Farm): People desk (crew roster with status chips),
 * the Work orders queue (assignment drawer), the day recap notice when a hand
 * falls ill, and the reassign suggestion card.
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
      'gap: a fresh farm has no hired hand and no absence record, so nothing publishes an onset day or a return day that a replay could reproduce',
    );
    await expect(page.getByText(/return day/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Assigning to an ill hand is refused and leaves the order unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no hand can be ill on a fresh farm, and there is no assignment drawer that would refuse the assignment while keeping the order unchanged',
    );
    await expect(page.getByText(/sick until day \d+/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Reassignment moves the order once: one completion, one wage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no reassignment flow exists, so the single completion and single wage cannot be shown',
    );
    await expect(page.getByText(/one completion/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Recovery restores availability on the stated day and updates the notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no absence or recovery notice exists on a fresh farm, so restoration on the stated day cannot be observed',
    );
    await expect(page.getByText(/recovery notice|is back/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Any disagreement between status, history and notices is surfaced, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no status/history/notice trio exists to disagree, and no inconsistency banner is rendered',
    );
    await expect(page.getByText(/inconsisten|disagree/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('No worker id, order id or tool name appears on the roster or drawer; hands and orders are picked by name and summary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the work-order queue prints raw order ids in monospace and binds enterprise ids; no assignment drawer picks hands by name or orders by summary',
    );
    await expect(page.getByText(/by name and summary/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
    await expect(page.getByText(/progress carries over/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Sick hands are disabled in place with a visible reason and return day, and the default replacement is never a disabled option.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no sick hand is listed with a disabled state, a reason and a return day; there is no replacement picker',
    );
    await expect(page.getByText(/sick until day \d+/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The 360 px drawer is a one-column bottom sheet with no horizontal overflow and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no assignment drawer to measure at 360 px or scan with axe; the work orders and workforce panels render inline in the tray',
    );
    await expect(page.getByText(/bottom sheet/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});
