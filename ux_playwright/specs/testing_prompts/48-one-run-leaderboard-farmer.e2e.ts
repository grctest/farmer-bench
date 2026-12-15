import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * One-run leaderboard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Benchmark desk with four panels - Runs,
 * Compare, Evidence and a Publication gate card. The gate card lists V1
 * (fairness), V10 (small sample) and verifier coverage as rows with pass/fail
 * and a reason. The Leaderboard tab shows the student's board with a "not
 * published" banner instead of a rank.
 */
const prompt = loadPrompt('testing_prompts/48-one-run-leaderboard-farmer.md');

/** The Integrity desk publishes the only gate verdicts in Guided Farm. */
async function openIntegrity(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('V10 uses the smallest `runCount` on the board and enforces the floor of five.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Benchmark desk, no run table with runCount and no V10 row comparing the smallest run to a floor of five',
    );
    await expect(office.getByText(/V10.*smallest.*5/i)).toBeVisible();
  });

  test('All-null fairness knobs cannot satisfy V1.', async ({ page }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no submission form exists, so there are no fairness knobs to leave null and no V1 verdict to fail closed',
    );
    await expect(office.getByText(/V1 fairness.*fail/i)).toBeVisible();
  });

  test('A missing verifier yields `publishable:false` with a named gate.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no verifier checklist and no publication attempt exist, so no named gate can fail with publishable:false',
    );
    await expect(office.getByText(/publishable: false/i)).toBeVisible();
  });

  test('A one-attempt board never publishes a rank.', async ({ page }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no leaderboard with a rank or a "not published" banner carrying the gate reason',
    );
    await expect(office.getByText(/not published - no rank/i)).toBeVisible();
  });

  test('Published evidence matches the recomputed gate set exactly.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no evidence bundle and no recomputed gate set to reconcile it against',
    );
    await expect(office.getByText(/evidence bundle matches the gate set/i)).toBeVisible();
  });

  test('No raw tool name, JSON or gate code appears alone; each gate shows a plain name beside its id, and `publishable:false` is written as a sentence.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    const text = await office.innerText();
    expect(text, 'the Integrity desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: no gate table exists; the boundary card shows only plain names with no gate ids, and publishable:false is never written as a sentence',
    );
    await expect(office.getByText(/cannot be published because/i)).toBeVisible();
  });

  test('Every count is unit-labelled ("1 run", "5 attempts") and the smallest runCount is shown as text beside V10\'s floor; a gate value the engine does not publish reads "not evaluated", never pass.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no counts with units, no runCount beside a V10 floor and no three-way pass/fail/not-evaluated verdict',
    );
    await expect(office.getByText(/not evaluated/)).toBeVisible();
  });

  test('The publication footer predicts each gate\'s verdict before submission, and the refusal receipt replaces it with the evaluated gate set.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no publication footer and no refusal receipt exist, so nothing predicts gate verdicts and no receipt replaces it',
    );
    await expect(office.getByText(/nothing will be published/i)).toBeVisible();
  });

  test('The refusal receipt names the first failing gate and links to the fix, and no rank is written to the board on a refusal.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no refusal receipt, no first-failing-gate sentence, no link to the fix and no board to leave unranked',
    );
    await expect(office.getByRole('link', { name: /fix the first gate/i })).toBeVisible();
  });

  test('Gate rows, the Compare drawer and the evidence links share one shell; Escape returns focus, and pass/fail is icon plus word, never colour alone.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no gate rows, Compare drawer or evidence links exist in one shell, and no pass/fail icon-plus-word verdict is rendered',
    );
    await expect(office.getByText(/verdict: (pass|fail) as icon plus word/i).first()).toBeVisible();
  });

  test('At 360 px the gate card and run table do not overflow the page, and an axe scan of the publication card reports no serious/critical violations.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate card, run table or publication card to test at 360 px or with axe',
    );
    await expect(office.getByText(/publication gate card/i)).toBeVisible();
  });

  test('A test names the behaviour: a one-run submission with null knobs and no verifiers is refused, lists V1, V10 and the verifier gate, and publishes no rank.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no submission flow, so a one-run submission cannot be refused nor its gate list and board state observed',
    );
    await expect(office.getByText(/V1 fairness/)).toBeVisible();
    await expect(office.getByText(/V10 small sample/)).toBeVisible();
  });
});
