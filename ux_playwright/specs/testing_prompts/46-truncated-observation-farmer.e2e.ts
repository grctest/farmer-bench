import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  keyboardShortcuts,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Truncated-observation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a new Signal drill card on the Journal desk.
 * It shows the day view as a stack of notice chips with a budget meter, a
 * "bury a critical alert" control, and a pinned row for the critical item and
 * its enabling action. The Inbox and Alerts tab show the same items unranked
 * so the student can compare ranked versus raw.
 *
 * Analysis (Partially supported): the engine already records a full truncation
 * witness and the History desk's Advisor view renders most of it (chars,
 * dropped alerts, critical ids, deadline ids, enabling tools, trim order), and
 * the Journal Notices tab states the engine total, the dropped count and the
 * visible slice; but there is no Signal drill, budget meter, bury control,
 * raw-versus-ranked comparison or tool-name survival list.
 *
 * Results (prompt_results/testing-readiness/truncated-observation-farmer):
 * partially functional; findings 0 critical, 0 high, 1 medium, 4 low - the
 * prompt notice trim keeps the newest 25 by id order instead of actionable
 * notices (F46-2), MAX_PROMPT_TOOL_NAMES is not exported although the docs link
 * it (F46-3), the prompt cites a missing doc file (F46-4) and the wrong owner
 * for availableToolsForState (F46-5), and dropped deadline alerts are listed
 * without a total (F46-6). The 12,000-character budget, 4,000 floor, 200-name
 * enabling-first tool slice and critical-first alert ranking are live.
 */
const prompt = loadPrompt('testing_prompts/46-truncated-observation-farmer.md');

/** The Journal tray's Notices tab, the honest notice slice. */
async function journalNotices(page: Page): Promise<Locator> {
  await openTray(page, 'Journal');
  await page.getByRole('button', { name: /^notices \(/ }).click();
  const notices = page.getByRole('region', { name: 'Journal notices' });
  await expect(notices).toBeVisible();
  return notices;
}

/** The History desk's Advisor view, which renders the truncation witness. */
async function advisorView(page: Page): Promise<Locator> {
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Advisor view' }).click();
  await expect(
    office.getByRole('tab', { name: 'Advisor view' }),
  ).toHaveAttribute('aria-selected', 'true');
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A buried critical alert survives with its enabling tool inside the documented caps.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    // The engine's total, the visible slice and the cap are stated.
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    await expect(notices.getByText(/showing \d+ of \d+/)).toBeVisible();
    const office = await advisorView(page);
    await expect(
      office.getByText(/No provider turns recorded yet|Largest prompt/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Signal drill, no notice stack and no critical pin pairing a buried alert with its enabling tool - the Advisor view prints dropped ids under separate badges with no reachability check, although the engine ranks critical first and keeps up to 8 critical alerts plus their enabling tools past the floor',
    );
    await expect(notices.getByText(/survived with its tool/i)).toBeVisible();
    await expect(notices.getByText(/reachable/i).first()).toBeVisible();
  });

  test('No more than the documented number of critical alerts or deadlines are dropped.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/sorted by id/)).toBeVisible();
    test.fail(
      true,
      'gap: F46-6 - no flood can be generated and no dropped-critical count is published anywhere: the Notices tab states the raw dropped total, not criticals and deadlines against a documented ceiling, and droppedDeadlineAlertIds is capped at 8 ids with no deadlineAlertsDropped count',
    );
    await expect(notices.getByText(/critical dropped:? 0/i)).toBeVisible();
    await expect(notices.getByText(/deadlines? dropped/i)).toBeVisible();
    await expect(notices.getByText(/12,000|25 notices/).first()).toBeVisible();
  });

  test('The 25-notice cap ranks by severity and deadline, not insertion order.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    // The current slice is honest that it is ordered by id, not severity.
    await expect(notices.getByText(/sorted by id/)).toBeVisible();
    test.fail(
      true,
      'gap: F46-2 - the prompt-level 25-notice cap is value.notices.slice(-25), newest by id, while the observation-level 100-notice cap is already actionable-first; the Notices tab shows no severity mix and no reason per item, so severity and deadline ranking cannot be compared with insertion order',
    );
    await expect(notices.getByText(/ranked by severity and deadline/i)).toBeVisible();
    await expect(notices.getByText(/severity/i).first()).toBeVisible();
  });

  test('Truncation never exceeds the 12,000-character budget or cuts below the 4,000-character floor.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await advisorView(page);
    await expect(
      office.getByText(/No provider turns recorded yet|Largest prompt/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no budget meter shows the 12,000-character budget or the 4,000-character floor together and no truncation can be run - the policy itself is implemented (12,000 default, 4,000 floor, trim order notices -> alerts -> transcript) but the floor is a server constant that never crosses to the UI',
    );
    await expect(office.getByText(/12,000 characters/)).toBeVisible();
    await expect(office.getByText(/4,000-character floor/)).toBeVisible();
  });

  test('Every dropped item is listed with a reason and remains in the inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/showing \d+ of \d+/)).toBeVisible();
    await page.getByRole('button', { name: /^inbox \(/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal inbox' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F46-6 - no dropped-item list with a per-item reason exists: the Notices tab only prints the aggregate dropped count and the trim section order, so a truncated item is not kept with its record and reason, and the deadline sample silently omits everything past 8 ids',
    );
    await expect(notices.getByText(/dropped.*because/i)).toBeVisible();
  });

  test('No raw tool name, JSON or internal prompt key appears on the drill surface; a tool is named by its player-facing label and its survival is a word ("survived", "cut").', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    const text = await notices.innerText();
    expect(text, 'the notices surface shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no drill surface, no player-facing tool label and no survived/cut wording - the notice row prints the enabling tool name in mono, and the 200-name cap is a module-local constant (F46-3) with no kept/cut list',
    );
    await expect(
      notices.getByText(/survived with its tool|cut at the cap/i).first(),
    ).toBeVisible();
  });

  test('Noise count and severity mix are bounded with visible totals, the character count is unit-labelled with grouped digits, and every projected number is marked as an estimate; an unpublished cap reads "unavailable", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no noise-count or severity-mix controls exist, and no character count or projected estimate is shown - a cap that is not published cannot read "unavailable" because no cap is shown at all, even though the caps are fixed (25 notices, 25 alerts, 200 tool names, 12,000 chars, 4,000 floor)',
    );
    await expect(notices.getByText(/characters used/i)).toBeVisible();
    await expect(notices.getByText(/severity mix/i)).toBeVisible();
    await expect(notices.getByText(/\(est\.\)|\(estimate\)/i).first()).toBeVisible();
    await expect(notices.getByText(/200/).first()).toBeVisible();
  });

  test('The predicted outcome (notices, characters, critical at risk) is shown before the flood runs, and the summary after it replaces the projection rather than sitting beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no flood can be previewed or run, so there is neither a projection nor a summary that replaces it; the engine already publishes a PromptWindow with overflow, estimatedChars and the dropped ids the projection would quote',
    );
    await expect(notices.getByText(/projected:.*notices/i)).toBeVisible();
    await expect(notices.getByText(/1 critical at risk/i)).toBeVisible();
    await expect(notices.getByText(/estimated/i).first()).toBeVisible();
  });

  test('Dropped chips keep their reason in text and stay 44 px targets; severity and truncation are never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no notice chips or dropped chips, so neither the reason text nor the 44 px target can be checked, and severity is not shown at all even though the engine ranks critical:0 first',
    );
    await expect(notices.getByText(/severity mix/i)).toBeVisible();
    await expect(notices.getByText(/critical|warning|info/).first()).toBeVisible();
    await expect(notices.getByText(/dropped/i).first()).toBeVisible();
  });

  test('Escape exits the drill and returns focus to the Signal drill card; the fixed seed is shown and replayable.', async ({
    page,
  }) => {
    await startFarm(page);
    // The journal keyboard path already works: ? opens help, j opens the
    // journal and h returns home.
    await keyboardShortcuts(page);
    await openTray(page, 'Journal');
    test.fail(
      true,
      'gap: there is no Signal drill card to open or return focus to, and no fixed-seed footer with a replay action - the Advisor view is read-only and the truncation record it renders has no replay control',
    );
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: /replay this flood/i }),
    ).toBeVisible();
  });

  test('At 360 px the budget meter and notice stack do not overflow horizontally, and an axe scan of the drill reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await advisorView(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no budget meter or notice stack and no drill to scan with axe; only the Advisor view empty state can be measured',
    );
    await expect(office.getByText(/budget meter/i)).toBeVisible();
  });

  test('A test names the behaviour: overfilling the notice list still keeps a buried critical alert and its enabling tool inside the caps, and the summary counts zero dropped criticals.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/showing \d+ of \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: F46-2 - the flood cannot be run from the UI, so the buried alert, its tool and the zero-dropped-critical summary cannot be exercised; and at the prompt boundary the newest-25 slice can evict an older actionable notice, so a zero-dropped-critical claim is not guaranteed by the current trim',
    );
    await expect(notices.getByText(/kept.*dropped.*pinned/i)).toBeVisible();
    await expect(notices.getByText(/critical dropped:? 0/i)).toBeVisible();
  });
});
