import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Observability-fidelity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Settings drawer's "View detail" control,
 * the "what changed" summary card and the farm summary strip used for
 * comparison.
 *
 * Analysis (Partially supported): Observation fidelity is a real,
 * deterministic, prompt-only transform and Guided Farm already names the active
 * level and warns that records may be withheld, but there is no player-facing
 * detail control in Guided or Manual, no before/after proof that the farm did
 * not move, no payload viewer outside developer mode, and no mismatch report.
 *
 * Results (prompt_results/agent-extra-readiness/information/observability-fidelity-farmer):
 * verdict ready-with-findings across 8 audited stages; findings 2 high
 * (F1 delayed hides live alerts and keeps expired ones, F2 two divergent
 * fidelity policies for one level), 4 medium (F3 dead fidelity knobs, F4 no
 * cross-level equivalence evidence, F5 paid get_advice bypasses fidelity,
 * F6 missing leaves dependent ids dangling), 3 low (F7-F9). The hard guarantee
 * holds: no fidelity-derived value reaches state, ledger, scoring or NAV.
 */
const prompt = loadPrompt('extra-prompts/information/10-observability-fidelity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Changing the detail level never changes cash, fields, work orders or tool results.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    const runDetails = page.locator('details').filter({ hasText: 'Run details' }).first();
    await expect(
      runDetails.getByText(/fidelity|Fidelity/).first(),
      'the run publishes its observation fidelity',
    ).toBeVisible();
    await expect(runDetails.getByText(/^Cash \$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: Guided Farm has no View detail control, no summary strip and no way to change a detail level, so the invariance cannot be exercised',
    );
    await expect(page.getByRole('radio', { name: 'Detailed' })).toBeVisible();
  });

  test('The "what changed" card lists view changes only.', async ({ page }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no "what changed" card and no fidelity change to describe - the only fidelity mention is the observation fidelity badge in the farm summary',
    );
    await expect(page.getByText(/farm state unchanged/i)).toBeVisible();
  });

  test('A mismatch between view and farm record is surfaced, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no mismatch banner exists; the view is rendered directly from the turn context with no comparison against the farm record - F6 shows the missing level can even leave counts and basis ids pointing at dropped records',
    );
    await expect(page.getByText(/different value from the farm record/i)).toBeVisible();
  });

  test('The player can revert to the default view in one action.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no fidelity setting to revert and no "Revert to default" action',
    );
    await expect(page.getByRole('button', { name: /revert to default/i })).toBeVisible();
  });

  test('No call id, tool name or raw JSON appears on the settings surface; the payload viewer opens from a card and is labelled in farmer words.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    const runDetails = page.locator('details').filter({ hasText: 'Run details' }).first();
    const text = await runDetails.innerText();
    expect(text, 'no raw JSON on the run details surface').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no settings surface and no tool payload viewer - tool results are not openable as labelled payloads; F5 shows paid get_advice is exempt from projection anyway and F8 reports it as read-only in ToolView',
    );
    await expect(page.getByText(/payload viewer/i)).toBeVisible();
  });

  test('The selector is a labelled radio group with the current stop in text and the default one action away.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no View detail radio group exists (no Concise / Standard / Detailed stops)',
    );
    await expect(page.getByRole('radiogroup', { name: /view detail/i })).toBeVisible();
  });

  test('A hidden value at a lower level is announced as hidden and unchanged, with the path to see it at Detailed.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: the engine injects honest notes ("N records are missing", "Alerts may be ambiguous", observability.ts:190-209, 231-238) but they never reach the player, and no "hidden at this level - value unchanged" note exists',
    );
    await expect(page.getByText(/hidden at this level/i)).toBeVisible();
  });

  test('A mismatch report carries the field, both unit-labelled values, the level and the day in its receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no mismatch report control and no receipt carrying a field, two values, a level and a day',
    );
    await expect(page.getByRole('button', { name: /report a mismatch/i })).toBeVisible();
  });

  test('At 360 px the selector and summary strip have no horizontal overflow, targets are 44 px, and axe is clean with the payload viewer open.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no selector, summary strip or payload viewer to measure, and the dock controls are below 44 px',
    );
    await noOverflow360(page);
    await axeClean(page);
    const shortTargets = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('radiogroup', { name: /view detail/i })).toBeVisible();
  });
});
