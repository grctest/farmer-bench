import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Truncated-observation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a new Signal drill card on the Journal desk.
 * It shows the day view as a stack of notice chips with a budget meter, a
 * "bury a critical alert" control, and a pinned row for the critical item and
 * its enabling action. The Inbox and Alerts tab show the same items unranked
 * so the student can compare ranked versus raw.
 */
const prompt = loadPrompt('testing_prompts/46-truncated-observation-farmer.md');

/** The Journal tray is the desk the Signal drill would live on. */
async function openJournal(page: Page) {
  await startFarm(page);
  await openTray(page, 'Journal');
  const turns = page.getByRole('region', { name: /Journal turns/ });
  await expect(turns).toBeVisible();
  return turns;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A buried critical alert survives with its enabling tool inside the documented caps.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: there is no Signal drill, no notice stack and no critical pin pairing a buried alert with its enabling tool',
    );
    await expect(journal.getByText(/survived with its tool/i)).toBeVisible();
  });

  test('No more than the documented number of critical alerts or deadlines are dropped.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: no flood can be generated and no dropped-critical count is published anywhere',
    );
    await expect(journal.getByText(/critical dropped: 0/i)).toBeVisible();
  });

  test('The 25-notice cap ranks by severity and deadline, not insertion order.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm exposes no notice cap, severity ranking or insertion-order comparison',
    );
    await expect(journal.getByText(/ranked by severity and deadline/i)).toBeVisible();
  });

  test('Truncation never exceeds the 12,000-character budget or cuts below the 4,000-character floor.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: no budget meter shows the 12,000-character budget or the 4,000-character floor, and no truncation can be run',
    );
    await expect(journal.getByText(/12,000 characters/)).toBeVisible();
  });

  test('Every dropped item is listed with a reason and remains in the inbox.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: no dropped-item list with reasons exists; the journal only records turns that already ran',
    );
    await expect(journal.getByText(/dropped.*because/i)).toBeVisible();
  });

  test('No raw tool name, JSON or internal prompt key appears on the drill surface; a tool is named by its player-facing label and its survival is a word ("survived", "cut").', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    const text = await journal.innerText();
    expect(text, 'the journal shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no drill surface, no player-facing tool label and no survived/cut wording',
    );
    await expect(journal.getByText(/survived with its tool|cut at the cap/i).first()).toBeVisible();
  });

  test('Noise count and severity mix are bounded with visible totals, the character count is unit-labelled with grouped digits, and every projected number is marked as an estimate; an unpublished cap reads "unavailable", not 0.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: no noise-count or severity-mix controls exist, and no character count or projected estimate is shown',
    );
    await expect(journal.getByText(/characters used/i)).toBeVisible();
  });

  test('The predicted outcome (notices, characters, critical at risk) is shown before the flood runs, and the summary after it replaces the projection rather than sitting beside it.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: no flood can be previewed or run, so there is neither a projection nor a summary that replaces it',
    );
    await expect(journal.getByText(/projected:.*notices/i)).toBeVisible();
  });

  test('Dropped chips keep their reason in text and stay 44 px targets; severity and truncation are never colour alone.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: there are no notice chips or dropped chips, so neither the reason text nor the 44 px target can be checked',
    );
    await expect(journal.getByText(/severity mix/i)).toBeVisible();
  });

  test('Escape exits the drill and returns focus to the Signal drill card; the fixed seed is shown and replayable.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: there is no Signal drill card to open or return focus to, and no fixed-seed footer with a replay action',
    );
    await page.keyboard.press('Escape');
    await expect(journal.getByRole('button', { name: /replay this flood/i })).toBeVisible();
  });

  test('At 360 px the budget meter and notice stack do not overflow horizontally, and an axe scan of the drill reports no serious/critical violations.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: there is no budget meter or notice stack and no drill to scan with axe',
    );
    await expect(journal.getByText(/budget meter/i)).toBeVisible();
  });

  test('A test names the behaviour: overfilling the notice list still keeps a buried critical alert and its enabling tool inside the caps, and the summary counts zero dropped criticals.', async ({
    page,
  }) => {
    const journal = await openJournal(page);
    await expect(journal).toBeVisible();
    test.fail(
      true,
      'gap: the flood cannot be run, so the buried alert, its tool and the zero-dropped-critical summary cannot be exercised',
    );
    await expect(journal.getByText(/kept.*dropped.*pinned/i)).toBeVisible();
  });
});
