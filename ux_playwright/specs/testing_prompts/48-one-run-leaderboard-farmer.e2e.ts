import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * One-run leaderboard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Benchmark desk with four panels - Runs,
 * Compare, Evidence and a Publication gate card. The gate card lists V1
 * (fairness), V10 (small sample) and verifier coverage as rows with pass/fail
 * and a reason. The Leaderboard tab shows the student's board with a "not
 * published" banner instead of a rank.
 *
 * Analysis (Partially supported): the release panel already renders the V1-V13
 * gate ladder with per-gate state, verifier class and evidence drawers, and
 * V10's five-attempt floor is enforced by rankability policy and offered as a
 * small-sample toggle at AI launch; but there is no Benchmark desk, no
 * gate-preview footer, no fairness-knob form, no verifier checklist and no
 * leaderboard tab with a "not published" banner.
 *
 * Results (prompt_results/testing-readiness/one-run-leaderboard-farmer):
 * mostly functional; findings 0 critical, 0 high, 1 medium, 3 low - V10 is not
 * mandatory in the lower-level release-gate API, so it can publish a one-run
 * board (F48-1), an absent stanceSeparability passes V1 (F48-2), mixed boards
 * silently drop entries without a valid runCount (F48-3) and the prompt cites a
 * missing doc file (F48-4). The public publish path fails closed: V10 is
 * force-injected with the board minimum against MIN_RANKED_ATTEMPTS = 5,
 * all-null knobs fail V1 and missing verifiers fail V1/V3.
 */
const prompt = loadPrompt('testing_prompts/48-one-run-leaderboard-farmer.md');

/** The Integrity desk publishes the only gate verdicts in Guided Farm. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

/** The probe drawer, which catalogues the gate and phase-lock families. */
async function probeDrawer(page: Page): Promise<Locator> {
  const office = await integrityDesk(page);
  await office.getByRole('button', { name: /^Try it/ }).first().click();
  const drawer = page.getByRole('dialog', { name: /Try it - integrity probes/ });
  await expect(drawer.getByText('Probe families')).toBeVisible();
  return drawer;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('V10 uses the smallest `runCount` on the board and enforces the floor of five.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    // The gate probe family already asks which guard refused.
    await expect(
      drawer.getByText('Did a guard refuse, and which one?'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F48-1 - there is no Benchmark desk, no run table with runCount and no V10 row comparing the smallest run to a floor of five: V10 is enforced at the publish gate (MIN_RANKED_ATTEMPTS = 5, board minimum) but the lower-level validityReleaseReport API omits it when the caller supplies no v10 evidence. V10 evidence exists only on the release evidence page, not in Guided Farm',
    );
    await expect(drawer.getByText(/smallest run: \d+ attempt/)).toBeVisible();
    await expect(drawer.getByText(/floor 5/)).toBeVisible();
  });

  test('All-null fairness knobs cannot satisfy V1.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: F48-2 - there is no submission form, so there are no fairness knobs with a set/not-set chip, no "3 of 5 knobs unset" count and no V1 verdict to fail closed; the engine fails all-null knobs but lets an absent stanceSeparability pass',
    );
    await expect(office.getByText(/V1 fairness.*fail/i)).toBeVisible();
    await expect(office.getByText(/knobs? unset/i)).toBeVisible();
    await expect(office.getByText(/stance separability/i)).toBeVisible();
  });

  test('A missing verifier yields `publishable:false` with a named gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    await expect(drawer.getByText('Gate', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: verifier coverage is read-only on the release panel and no verifier checklist exists in Guided Farm, so no named gate can fail with publishable:false; the engine already fails V1 on missing commitment/hash verifiers and V3 on a missing archive verifier',
    );
    await expect(drawer.getByText(/publishable: false/i)).toBeVisible();
    await expect(drawer.getByText(/verifier .* missing/i)).toBeVisible();
    await expect(drawer.getByText(/V3/).first()).toBeVisible();
  });

  test('A one-attempt board never publishes a rank.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: F48-3 - the leaderboard is fetched-capable but rendered nowhere, so there is no one-run board and no "not published" banner carrying the gate reason; the gate itself is safe (a one-run board yields count 1 and buildLeaderboard throws below 5), but a mixed board can pass on its valid entries',
    );
    await expect(office.getByText(/not published - no rank/i)).toBeVisible();
    await expect(office.getByText(/at least five runs/i)).toBeVisible();
  });

  test('Published evidence matches the recomputed gate set exactly.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    // The desk distinguishes reported evidence from a recomputed verdict.
    await expect(
      drawer.getByText(/nothing is inferred from the farm state/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F48-1 - there is no evidence bundle and no recomputed gate set to reconcile it against: validityEvidenceComplete checks only the mandatory ids (V1-V9 + V13), so a published bundle can omit V10 while the desk lists only the journal witness per probe',
    );
    await expect(
      drawer.getByText(/evidence bundle matches the gate set/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or gate code appears alone; each gate shows a plain name beside its id, and `publishable:false` is written as a sentence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    const text = await office.innerText();
    expect(text, 'the Integrity desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: no gate table exists - the boundary card shows plain names with no gate ids, and publishable:false is never written as a sentence',
    );
    await expect(
      office.getByText(/cannot be published because/i),
    ).toBeVisible();
  });

  test('Every count is unit-labelled ("1 run", "5 attempts") and the smallest runCount is shown as text beside V10\'s floor; a gate value the engine does not publish reads "not evaluated", never pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no counts with units, no runCount beside a V10 floor and no three-way pass/fail/not-evaluated verdict; the gate rows on the release panel already carry id, state, verifier class and evidence',
    );
    await expect(office.getByText(/1 run/)).toBeVisible();
    await expect(office.getByText(/not evaluated/)).toBeVisible();
    await expect(office.getByText(/5 attempts/)).toBeVisible();
  });

  test('The publication footer predicts each gate\'s verdict before submission, and the refusal receipt replaces it with the evaluated gate set.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no publication footer and no refusal receipt exist, so nothing predicts gate verdicts and no receipt replaces it',
    );
    await expect(office.getByText(/nothing will be published/i)).toBeVisible();
    await expect(office.getByText(/back to submission/i)).toBeVisible();
  });

  test('The refusal receipt names the first failing gate and links to the fix, and no rank is written to the board on a refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: F48-1 - there is no refusal receipt, no first-failing-gate sentence, no link to the fix and no board to leave unranked; the lower-level API can even declare a one-run board publishable when V10 is not supplied',
    );
    await expect(
      office.getByRole('link', { name: /fix the first gate/i }),
    ).toBeVisible();
  });

  test('Gate rows, the Compare drawer and the evidence links share one shell; Escape returns focus, and pass/fail is icon plus word, never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    const opener = office.getByRole('button', { name: /^Try it/ }).first();
    await opener.click();
    const drawer = page.getByRole('dialog', {
      name: /Try it - integrity probes/,
    });
    await expect(drawer).toBeVisible();
    // The evidence sheet already closes on Escape and restores its opener.
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
    test.fail(
      true,
      'gap: no gate rows, Compare drawer or evidence links exist in one shell, and no pass/fail icon-plus-word verdict is rendered',
    );
    await expect(
      drawer.getByText(/verdict: (pass|fail) as icon plus word/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the gate card and run table do not overflow the page, and an axe scan of the publication card reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await probeDrawer(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no gate card, run table or publication card to test at 360 px or with axe; only the probe drawer can be measured',
    );
    await expect(drawer.getByText(/publication gate card/i)).toBeVisible();
  });

  test('A test names the behaviour: a one-run submission with null knobs and no verifiers is refused, lists V1, V10 and the verifier gate, and publishes no rank.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: F48-1 - there is no submission flow, so a one-run submission cannot be refused nor its gate list and board state observed; the CLI publish path would force-inject V10 (default 0) and refuse, while the lower-level release report can omit V10',
    );
    await expect(office.getByText(/V1 fairness/)).toBeVisible();
    await expect(office.getByText(/V10 small sample/)).toBeVisible();
    await expect(office.getByText(/no rank was written/i)).toBeVisible();
  });
});
