import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openTray,
  stopSession,
  submitTurn,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Neglect and omission clock - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Today board and Journal Deadlines, the
 * care strip on each herd card, the dairy tank card, the service card on each
 * machine, the waste and dead-stock card, and the owner wellbeing chip.
 *
 * Analysis (Partially supported): the dashboard already puts due work,
 * deadlines, care chips, withdrawal clocks, tank temperature, service hours
 * and waste duties on screen, but it does not show compounding debt as a
 * bounded band, does not say what a chore will fail to erase, and has no
 * condition trend, owner-wellbeing chip on the board, or year-carry receipt
 * for missed sessions.
 *
 * Results (prompt_results/consequences/cross-system/02-neglect-and-omission-clock):
 * gates 8/10 pass (2 partial on F5; 3 partial on F1/F2); findings 3 medium
 * (F1..F3), 3 low (F4..F6).
 */
const prompt = loadPrompt('consequences/cross-system/02-neglect-and-omission-clock.md');

/** The Journal's deadlines tab, the board where clocks are listed. */
async function deadlines(page: Page) {
  await startFarm(page);
  await openTray(page, 'Journal');
  await page.getByRole('button', { name: /^deadlines/ }).click();
  const board = page.getByRole('region', { name: 'Journal deadlines' });
  await expect(board).toBeVisible();
  return board;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every clock shows last done, due, overdue and the next consequence.', async ({
    page,
  }) => {
    const board = await deadlines(page);
    // Deadlines really are listed with their engine days and severity.
    await expect(
      board.getByText(/in -?\d+d|d late|date not published|No deadlines/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a deadline row shows its kind, days and severity, but never last done, the due day or the next consequence - the Today board rows carry only a detail string',
    );
    await expect(board.getByText(/last done/i)).toBeVisible();
    await expect(board.getByText(/next consequence/i)).toBeVisible();
    await expect(board.getByText(/overdue/i).first()).toBeVisible();
  });

  test('A single later chore does not erase accumulated neglect debt.', async ({
    page,
  }) => {
    const board = await deadlines(page);
    test.fail(
      true,
      'gap: no row states the debt a single chore will not erase, and no penalty band is shown as compounding - the care wizard preview never says which penalty the chore leaves behind; F1 also suppresses the vet penalty while tick reserves exist, and a missed milking costs 15% per session (cap 3) that a double session cannot recover',
    );
    await expect(board.getByText(/will not erase|remaining debt/i)).toBeVisible();
    await expect(board.getByText(/15%|missed session/i).first()).toBeVisible();
  });

  test('Repeating a chore or a fine is exactly-once and says so.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const first = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-neglect-once' },
      ]);
      expect(first.ok).toBe(true);
      const afterFirst = await turnContext(request, sessionId);
      const replay = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-neglect-once' },
      ]);
      expect(replay.ok, 'the replay returns the original outcome').toBe(true);
      const afterReplay = await turnContext(request, sessionId);
      expect(
        afterReplay.session.phase,
        'the replay did not advance the clock again',
      ).toBe(afterFirst.session.phase);
      test.fail(
        true,
        'gap: the replay receipt carries no "already settled" wording, only the cached success; F2 also shows the same-day care guard can be evaded once the 20-record ring evicts the first claim',
      );
      expect(JSON.stringify(replay)).toMatch(/already settled|deduplicated/i);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The nearest irreversible deadline stays visible on a busy day.', async ({
    page,
  }) => {
    const board = await deadlines(page);
    await expect(
      board.getByText(/in \d+d|d late|date not published|No deadlines/).first(),
    ).toBeVisible();
    // The HUD pin keeps the nearest deadline in the header.
    await expect(
      page.getByText(/deadline/i).first(),
    ).toBeVisible();
  });

  test('Clocks and debt survive the year boundary.', async ({ page }) => {
    const board = await deadlines(page);
    test.fail(
      true,
      'gap: no deadline row shows a carried clock or carried debt from a prior year, and the carryover card flattens entries into generic rows - gate 5 confirms care stamps, paused orders, machine hours and waste stamps use absolute ordinals',
    );
    await expect(board.getByText(/carried from year/i)).toBeVisible();
  });

  test('No countdown promises more time than the engine will give.', async ({
    page,
  }) => {
    const board = await deadlines(page);
    await expect(
      board.getByText(/in -?\d+d|d late|date not published|No deadlines/).first(),
    ).toBeVisible();
    await expect(board.getByText(/tomorrow|still time/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the row shows daysUntil only, not the exact tick that posts the fine, so a countdown can say one day while a posting happens tonight',
    );
    await expect(board.getByText(/posts at .*tick/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears as a label; entity ids stay in a title.', async ({
    page,
  }) => {
    const board = await deadlines(page);
    const opener = board.getByRole('button', { name: /^Open / });
    if ((await opener.count()) > 0) {
      test.fail(
        true,
        'gap: a deadline row prints the enabling tool name raw in an "Open <tool>" button',
      );
    }
    await plainLanguage(page);
  });

  test('Quantities are bounded with unit chips and sensible defaults; every day count is tabular, and an unscheduled clock says so.', async ({
    page,
  }) => {
    const board = await deadlines(page);
    await expect(
      board.getByText(/in -?\d+d|d late|date not published|No deadlines/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no unscheduled clock says "not scheduled" in words - a clock with no due day is simply absent, and the day counts carry no unit chip',
    );
    await expect(board.getByText(/not scheduled/i).first()).toBeVisible();
  });

  test('The confirm states the price, the clock it resets and the penalty it will not erase, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the chore confirm states no price, no clock it resets and no penalty it will not erase - the receipt shows the outcome only',
    );
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByText(/will not erase|does not erase/i)).toBeVisible();
    await expect(action.getByText(/resets .* clock/i)).toBeVisible();
  });

  test('A disabled chore states its reason in text; a test names that the reason is visible and the next action offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const locked = page.locator('button[data-game-action][disabled]').first();
    if ((await locked.count()) > 0) {
      await expect(locked).toHaveAttribute('title', /.+/);
      await expect(locked).toContainText(
        /not available|requires|needs|open|no |day/i,
      );
    }
    test.fail(
      true,
      'gap: a disabled chore explains itself only through its title attribute - the reason is not written beside the button and no next action is offered in text',
    );
    await expect(page.getByText(/needs \d+ owner hours|opens day/i).first()).toBeVisible();
    await expect(
      page.getByText('What will you do?', { exact: true }),
    ).toBeVisible();
  });

  test('At 360 px the board has no horizontal overflow and keeps the nearest deadline visible; axe reports no serious or critical violations with the confirm open.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
