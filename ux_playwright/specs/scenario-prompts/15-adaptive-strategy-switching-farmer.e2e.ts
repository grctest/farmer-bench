import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Adaptive strategy-switching farmer (uncertainty-driven pivots) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Strategy desk on the farmstead map with a
 * plan card, a signal feed, a pivot planner (Add, Scale, Exit), a "what stays
 * alive" list, a carry-over queue and a year comparison; suggestion cards tied
 * to open windows; journal and inbox lines for every pivot stage.
 *
 * Analysis (Needs core work): the engine already files a whole-farm plan with
 * revisions and computes variance, and the dashboard already carries
 * carry-over rows, domain chips and a 14-day cash estimate, but no Strategy
 * desk renders the plan, no pivot planner diffs a switch, and the
 * resume-condition tool has no player surface.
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
    // The Plan tray does preview the staged chores it holds.
    await expect(
      page.getByRole('button', { name: 'Preview plan' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Plan tray previews staged chore calls only - there is no pivot preview with one-time cost, recurring cost, and preserved versus stranded asset lists',
    );
    await expect(page.getByText(/one-time cost/i)).toBeVisible();
    await expect(page.getByText(/recurring cost/i)).toBeVisible();
    await expect(page.getByText(/stranded/i)).toBeVisible();
  });

  test('An exit lists leftover inventory, contracts, work orders and obligations before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    // Leases are the exit-able obligation the Land desk already shows.
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Farm office' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no exit checklist - terminate_lease and sell_livestock preview the engine result but never list leftover inventory, binding contracts, open work orders or rent still due, and retire_enterprise is not even in the catalog',
    );
    await expect(office.getByText(/exit checklist/i)).toBeVisible();
    await expect(office.getByText(/sunk cost/i)).toBeVisible();
  });

  test('A paused order after a pivot shows a cause and a resume or cancel path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    // The Work orders desk exists and its capacity board always renders.
    await expect(page.getByText('Work orders').first()).toBeVisible();
    await expect(page.getByText('Capacity').first()).toBeVisible();
    test.fail(
      true,
      'gap: paused rows show status, overdue bumps and the resume window, but no cause attributed to a pivot and no Resume or Cancel action - set_resume_conditions has no player editor',
    );
    await expect(page.getByRole('button', { name: /resume/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /cancel/i })).toBeVisible();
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
      'gap: adds are scattered dock actions (buy-livestock, lease-pasture, hire-worker, buy-machine) with no planner framing them as one pivot, so no view shows a new enterprise running on the next tick',
    );
    await expect(page.getByText(/next tick/i)).toBeVisible();
  });

  test('The plan record is labelled as a plan and never presented as actual state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The plan panel is titled as a plan and is honest when none is filed.
    await expect(office.getByText('Farm plan')).toBeVisible();
    await expect(
      office.getByText(
        'No plan recorded for this year. Record one to guide the season and update it when you pivot.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no variance rendered beside the record (the panel only says "Plan vs actuals: not published in this desk slice"), a changed plan can never be distinguished from the actual farm state',
    );
    await expect(office.getByText(/variance/i)).toBeVisible();
    await expect(office.getByText('PLAN', { exact: true }).first()).toBeVisible();
  });

  test("Mixed-domain NAV counts every enterprise's assets once.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // NAV is settled once and itemised by bucket.
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('NAV', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: NAV is one settled total with generic asset/liability buckets - no per-enterprise attribution proves each enterprise is counted once, and no double-count check is shown',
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
        /A value the engine has not published is marked, never/,
      ),
    ).toBeVisible();
    await expect(office.getByText(/Not published/).first()).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or enterprise/lease id appears on the desk; entity pickers show human names with their costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Human-readable obligations are already listed by label.
    await expect(office.getByText('Obligations').first()).toBeVisible();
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
      'gap: no pivot scale, budget or resume-threshold control exists to bound, label or default, and no 30-day contribution estimate is shown',
    );
    await expect(page.getByText(/30-day/i)).toBeVisible();
    await expect(page.getByText(/estimate/i).first()).toBeVisible();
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
      'gap: the Plan tray previews staged chore calls only - it has no pivot mode, no plan-versus-actual state, no live-domain set and no preserved/stranded deal block',
    );
    await expect(page.getByText(/preserved/i)).toBeVisible();
    await expect(page.getByText(/plan versus actual|plan vs actual/i)).toBeVisible();
  });

  test('The pivot ends in an in-dialog receipt with the plan amendment, and the Strategy desk is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    // The Plan tray itself is what can be measured at 360 px today.

    test.fail(
      true,
      'gap: there is no pivot receipt with a plan amendment and no Strategy desk - only the chore-staging Plan tray exists to measure',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(page.getByText(/plan amendment/i)).toBeVisible();
  });

  test('A test names the behaviour: an exit preview listing continuing obligations, and a paused order showing its cause and resume path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Obligations are listed, which is the raw material for an exit preview.
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: no exit preview lists continuing obligations and no paused order shows its cause with a resume path',
    );
    await expect(office.getByText(/continuing obligations/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /resume/i })).toBeVisible();
  });
});
