import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Night-passes farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Standing Rules panel before night (rule
 * cards with kind and capability), and the Night brief after - an ordered
 * timeline with a "Standing rules" section followed by a "Scheduler passes"
 * section. Proposed orders link from the brief.
 *
 * Analysis (Partially supported): the equipment desk lists engine rule kinds
 * and the last night's executions with honest applied/reason labels, and the
 * recap shows four fixed Night-close rows, but there is no pre-night
 * capability summary and no ordered brief that separates standing rules from
 * scheduler passes.
 *
 * Results (prompt_results/agent-extra-readiness/operations/night-passes-farmer):
 * nightly passes are real and ordered - runNightAutomations has one live
 * caller and fires every rule in array order before the scheduler passes -
 * but one rule kind is notice-only and two shared kinds are ambiguous;
 * findings 4 low (FB-08-01..FB-08-04).
 */
const prompt = loadPrompt('extra-prompts/operations/08-night-passes-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Every registered rule appears in the brief in the engine's execution order.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: the Equipment desk lists rules by kind and the nightly log newest-first from notices; there is no Night brief that keeps every registered rule in execution order. The engine order is verified (stage 3-4): runNightAutomations has exactly one caller, the scheduler system, and fires rules in registration order at Night close - only irrigation_timer ever proposes a work order (stage 7); FB-08-04 (Low) is that registered rules are not even in the Observation, only in get_automation_status',
    );
    await expect(office.getByRole('region', { name: /Night brief/ })).toBeVisible();
  });

  test('Each entry is labeled as performed, proposed, advised or checked - never ambiguous.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: nightly log entries carry an outcome label such as Delivered / No-op / No power / Notice and a raw notice code, never the performed/proposed/advised/checked vocabulary; FB-08-03 (Low): AutomationExecution.applied is true for notice-only executions, so the log cannot separate a real state change from a notice',
    );
    await expect(
      office.getByText(/^(Performed|Proposed|Advised|Checked)\b/).first(),
    ).toBeVisible();
  });

  test('A rule kind that only emits a notice is visibly advisory and never shows a created order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: rule kinds are shown as raw kind names with a one-paragraph summary; no capability label marks an advisory kind and no brief entry distinguishes advice from a created order. FB-08-01 (Low): the security rule kind can never produce a state effect (both serving assets are notice_only) yet its executions report applied: true',
    );
    await expect(office.getByText(/advises only/i).first()).toBeVisible();
    await expect(office.getByText(/Advised - not automated/)).toBeVisible();
  });

  test('Capital rules show real effects or an honest advisory label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: the asset card shows only a last run, and the morning brief has no capital group saying whether capital automation acted or advised; FB-08-01 (Low): 7 of 9 asset kinds produce real effects but generator_auto_transfer and security_camera are notice_only, and FB-08-02 (Low): unbound multi-asset kinds bind nothing (assetForRule returns undefined) instead of the documented exactly one asset',
    );
    await expect(office.getByRole('heading', { name: /Capital/ })).toBeVisible();
  });

  test('Scheduler passes appear after standing rules, in order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: one flat nightly log mixes automation, power and generator notices; there is no two-section brief with standing rules before scheduler passes. The engine ordering itself is verified (stage 6): standing rules run first, then the scheduler passes, in code order',
    );
    await expect(office.getByRole('heading', { name: 'Standing rules' })).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Scheduler passes' })).toBeVisible();
  });

  test('No raw rule kind, pass name or JSON appears on a player surface; kinds read in plain words with the engine name only in a details disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: the rule catalogue prints the raw rule kind in monospace and the nightly log prints raw notice codes, with no details disclosure around them',
    );
    await expect(office.getByText(/Performs work - creates or changes/)).toBeVisible();
    await noEngineIds(page);
  });

  test('The pre-night summary is bounded and complete (enabled rules by capability), and the post-night brief repeats it with outcomes so the player can compare.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    test.fail(
      true,
      'gap: the sleep confirmation has no rule roll-call and no capability counts, and the post-night brief repeats nothing because it does not exist; FB-08-04 (Low): registered standing rules are not in the Observation, so the confirmation would have to call get_automation_status separately',
    );
    await expect(sleep.getByText(/\d+ rules? enabled/)).toBeVisible();
  });

  test('Every brief entry is a receipt line - performed, proposed with its order link, advised, checked or failed with a reason - and the brief stays until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    test.fail(
      true,
      'gap: the journal keeps turn receipts, but no Night brief entry links a proposed order or marks advised/checked/failed with a reason, and no brief stays until dismissed',
    );
    await expect(
      page.getByRole('link', { name: /Proposed order/ }).first(),
    ).toBeVisible();
  });

  test('A test names the advisory distinction: a rule that only emits a notice never renders a created order id or an "executed" chip.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Nightly farm log/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no advisory entry to distinguish - the nightly log shows one flat outcome chip per notice and no created-order link at all; FB-08-03 means a notice-only execution is not distinguishable from one that changed state',
    );
    await expect(office.getByText(/Advised - not automated/)).toBeVisible();
    await expect(office.getByText(/\bexecuted\b/i)).toHaveCount(0);
  });
});
