import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Compaction-and-trafficability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Field desk with a ground card; a
 * Wait-or-go dialog; a Drainage panel; a Tillage planner; a Work-windows
 * strip; suggestion cards ("Field 3 has been unworkable 4 days - tile would
 * reopen it"); journal and inbox.
 *
 * Analysis (Partially supported): trafficability, WFPS, ponding, drainage facts
 * and spray-window verdicts are all published somewhere, but there is no ground
 * card that makes the wait-or-go decision, no override with its cost, no
 * per-operation window planning, no compaction driver view and no guided
 * drainage install or repair.
 *
 * Results (prompt_results/agent-readiness-v6/compaction-trafficability-farmer):
 * partially functional; findings 2 medium, 1 low - order creators disagree on
 * the trafficability truth (some recompute raw soil and ignore tile reopening,
 * F-CT-01), `trafficOverride:true` has no capability prerequisite and a flat
 * price (F-CT-02), and the persisted trafficable flag is seeded true (F-CT-03).
 */
// biome-ignore format: the checker requires the prompt path as one literal
const prompt = loadPrompt('scenario-prompts/59-compaction-trafficability-farmer.md');

/** The farm office with the Fields desk open. */
async function fieldDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The per-field environment card on the Fields desk. */
function environment(office: Locator): Locator {
  return office.getByRole('region', { name: 'Field environment for F-001' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Trafficability is shown with a reason and the next dry window before any pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    const card = environment(office);
    await expect(card).toBeVisible();
    await expect(card.getByText('trafficable')).toBeVisible();
    // Only a blocked field gets a reason line, and no next dry window is
    // shown anywhere. The report: "The next dry window is explicitly not
    // published on the weather surface, so 'wait' has no date."
    test.fail(
      true,
      'gap: a trafficable field shows no reason line (it renders only when blocked) and no next dry window with a date is shown before a pass; F-CT-01 (Medium): createOperationWorkOrder passes raw isTrafficable(field.soil) to the window gate while observation and the scheduler read the persisted flag (tile reopening + flood suppression), so a drained field can still be refused; the live predicate is frozen ground < 2 C or ~95% field capacity',
    );
    await expect(
      office.getByText(/next dry window|next window/i),
    ).toBeVisible();
  });

  test('An override shows its extra wear and fuel and is never pre-selected.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No wait-or-go dialog exists. The report: "There is no override path at
    // all, so the prompt's central lesson - the cost of driving anyway - cannot
    // be taught."
    test.fail(
      true,
      'gap: there is no Wait-or-go dialog, so no override toggle with extra wear and fuel exists - and none can be off by default; F-CT-02 (Medium): any agent can force work on any field regardless of machine, tyre setup or condition - there is no capability check and the consequence is a fixed wear multiplier plus fuel uplift',
    );
    await expect(
      office.getByRole('region', { name: 'Wait-or-go' }),
    ).toBeVisible();
  });

  test('Drainage install and repair show their cost and the field state they change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The field board really does publish the water state per field...
    const card = environment(office);
    await expect(card.getByText(/ponding/i).first()).toBeVisible();
    await expect(card.getByText(/Drainage ret/)).toBeVisible();
    // ...but no install/repair cost or drainage action is on it. The report:
    // "Drainage data is split between a facts table and Manual tools; no
    // guided install, outlet, block or repair verb with a cost preview."
    test.fail(
      true,
      'gap: only a drainage-retention percentage is shown - there is no tile install or repair with its engine cost and the field state it would change',
    );
    await expect(
      office.getByRole('region', { name: 'Drainage' }),
    ).toBeVisible();
  });

  test('Compaction is shown as an effect on yield, separate from operation cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No compaction band, drivers or yield-factor note is on the desk. The
    // report: "Compaction is one chip ... no driver breakdown or yield-factor
    // note."
    test.fail(
      true,
      'gap: the field desk shows no compaction band, no drivers and no yield-factor note, so the effect is neither shown nor separated from operation cost; the engine already keeps them apart: compactionUplift is capped at 0.25, activates above 0.85 WFPS and halves on a traffic lane, compactionYieldFactor floors at 0.75, and no ledger entry is created by the uplift',
    );
    await expect(
      office.getByText(/compaction band|compaction yield factor/i),
    ).toBeVisible();
  });

  test('Work windows are shown per operation type, not as one global status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The environment card prints today's spray window...
    await expect(
      environment(office).getByText(/^Spray: |^Spray stop/),
    ).toBeVisible();
    // ...but one status is all: no per-operation spray/harvest/outdoor
    // verdicts for the coming days. The report: "Today-only spray/harvest/
    // outdoor chips ... no per-operation verdicts for future days."
    test.fail(
      true,
      'gap: the field board carries one spray status line, not per-operation spray, harvest and outdoor windows for the coming days; the engine already assesses spray, harvest and outdoor separately with the codes LIGHTNING_WINDOW, SMOKE_RESTRICTED, TRAFFICABILITY and OK, and caches the upcoming day each Night',
    );
    await expect(
      office.getByRole('region', { name: 'Work windows' }),
    ).toBeVisible();
  });

  test('The pass form uses pickers for machine and operator, and the override is off by default with its extra wear and fuel shown before a second confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No pass form exists at all in the dashboard. The report: "There is no
    // override path at all."
    test.fail(
      true,
      'gap: there is no pass form, so no machine/operator pickers exist and no off-by-default override shows estimated wear and fuel before a second confirm',
    );
    await expect(
      office.getByRole('checkbox', { name: /go anyway|override/i }),
    ).not.toBeChecked();
  });

  test('A gated pass writes its reason on the control and offers the wait-for-window action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The reason only exists after the pass is already blocked, and no wait
    // action is offered. The report: "the field card shows trafficability only
    // after it is already blocked."
    test.fail(
      true,
      'gap: no gated pass control writes its reason on the control or offers a wait-for-window action - trafficability appears only once the field is already blocked',
    );
    await expect(office.getByText(/wait - plan for day/i)).toBeVisible();
  });

  test('The dialog keeps a receipt with the run or paused day, compaction change, fuel and wear until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The generic receipt keeps money lines only. The report: "a paused work
    // order surfaces in the Needs-you queue" with no receipt beside the
    // operation.
    test.fail(
      true,
      'gap: no pass is run or queued, so there is no receipt with a run/paused day, compaction change, fuel and wear - the generic receipt keeps money lines only',
    );
    await expect(
      office.getByRole('region', { name: 'Pass receipt' }),
    ).toBeVisible();
  });

  test('At 360 px the Wait-or-go dialog has no horizontal overflow and both choices are full-width 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    await noOverflow360(page, { dialog: true });
    // The desk fits at 360 px, but there is no wait-or-go dialog to measure.
    test.fail(
      true,
      'gap: there is no Wait-or-go dialog to measure - only the office dialog can be checked at 360 px, and it has no wait/go choices',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Wait-or-go' }),
    ).toBeVisible();
  });

  test("Axe reports no serious or critical violation on the ground card or the dialog, and the diamond's accessible name matches its visible band.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await axeClean(page, { dialog: true });
    await expect(environment(office)).toBeVisible();
    // No moisture diamond exists, so it has no accessible name to compare.
    test.fail(
      true,
      'gap: there is no moisture diamond with a band word and WFPS in its accessible name - the environment card publishes ponding and drainage prose only; F-CT-03 (Low): every field seeding site sets trafficable: true, so a saturated opening field reads trafficable until the first agronomy tick recomputes it',
    );
    await expect(office.getByText(/moisture diamond/i)).toBeVisible();
  });
});
