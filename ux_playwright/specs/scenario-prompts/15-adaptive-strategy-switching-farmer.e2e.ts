import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Adaptive strategy-switching farmer (uncertainty-driven pivots) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Strategy desk on the farmstead map with a
 * plan card, a signal feed, a pivot planner (Add, Scale, Exit), a "what stays
 * alive" list, a carry-over queue and a year comparison; suggestion cards tied
 * to open windows; journal and inbox lines for every pivot stage.
 */
const prompt = loadPrompt('scenario-prompts/15-adaptive-strategy-switching-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A pivot preview shows one-time cost, recurring cost, preserved assets and stranded assets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Plan tray only stages chores; there is no pivot preview with one-time cost, recurring cost, preserved and stranded assets',
    );
    await expect(page.getByText(/one-time cost/i)).toBeVisible();
  });

  test('An exit lists leftover inventory, contracts, work orders and obligations before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no exit checklist; the Plan tray has no enterprise exit action at all',
    );
    await expect(page.getByText(/exit checklist/i)).toBeVisible();
  });

  test('A paused order after a pivot shows a cause and a resume or cancel path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no carry-over queue; a paused order has no cause line and no resume or cancel action',
    );
    await expect(page.getByRole('button', { name: /resume/i })).toBeVisible();
  });

  test('A newly added enterprise visibly runs on the next tick.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no add-enterprise pivot exists, so nothing shows a new enterprise running on the next tick',
    );
    await expect(page.getByText(/next tick/i)).toBeVisible();
  });

  test('The plan record is labelled as a plan and never presented as actual state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Farm plan')).toBeVisible();
    await expect(
      office.getByText(
        'No plan recorded for this year. Record one to guide the season and update it when you pivot.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the plan card has no variance beside the record, so a changed plan is never distinguished from the actual farm state',
    );
    await expect(office.getByText(/variance/i)).toBeVisible();
  });

  test('Mixed-domain NAV counts every enterprise\'s assets once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('NAV', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: NAV is one settled total; no per-enterprise asset list proves each enterprise is counted once, and no double-count check is shown',
    );
    await expect(office.getByText(/counted once|no double count/i)).toBeVisible();
  });

  test('Any projection the engine cannot publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk states and follows the rule: unpublished values are marked,
    // never estimated in the UI.
    await expect(
      office.getByText(
        'A value the engine has not published is marked, never estimated here.',
      ),
    ).toBeVisible();
    await expect(office.getByText(/Not published/).first()).toBeVisible();
  });

  test('No raw tool name, JSON or enterprise/lease id appears on the desk; entity pickers show human names with their costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: ids are printed in monospace throughout the desk (records, obligations, policies) and there is no enterprise or lease picker showing a human name with its cost',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /enterprise|lease/i }),
    ).toBeVisible();
  });

  test('Pivot scale, budget and resume thresholds are bounded, unit-labelled and defaulted; the 30-day contribution is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pivot scale, budget or resume-threshold control exists, and no 30-day contribution estimate is shown',
    );
    await expect(page.getByText(/30-day/i)).toBeVisible();
  });

  test('The pivot preview shows current state (plan versus actual, domains live) next to the choice, and the deal - costs, preserved, stranded - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByRole('button', { name: 'Preview plan' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Plan tray previews staged chore calls only; it has no pivot mode, no plan-versus-actual state and no preserved/stranded deal block',
    );
    await expect(page.getByText(/preserved/i)).toBeVisible();
  });

  test('The pivot ends in an in-dialog receipt with the plan amendment, and the Strategy desk is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no pivot receipt with a plan amendment and no Strategy desk; only the Plan tray exists to measure at 360 px',
    );
    await expect(page.getByText(/plan amendment/i)).toBeVisible();
  });

  test('A test names the behaviour: an exit preview listing continuing obligations, and a paused order showing its cause and resume path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: no exit preview lists continuing obligations and no paused order shows a cause with a resume path',
    );
    await expect(office.getByText(/continuing obligations/i)).toBeVisible();
  });
});
