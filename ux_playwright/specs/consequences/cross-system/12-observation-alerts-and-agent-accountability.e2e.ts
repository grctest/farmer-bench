import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Observation, alerts and agent accountability - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Journal and Inbox, the alert bell, entity
 * badges, the deadline wall and the alert detail drawer.
 *
 * Analysis (Partially supported): the journal already ranks and de-duplicates
 * alerts, pins the nearest deadline, keeps truthful truncation counts, explains
 * refusals as rules and traces rejected AI calls in plain language, but an alert
 * has no detail view with progression and consequence, no resolved/ignored
 * review, no year-boundary card and no in-game observability picker.
 *
 * Results (prompt_results/consequences/cross-system/12-observation-alerts-and-agent-accountability):
 * overall Partially functional; the observation pipeline is real and layered -
 * alerts are severity-ranked and deduplicated, enabling tools are validated at
 * boot, and critical alerts and nearest deadlines survive truncation; findings
 * 0 high, 2 medium (F12-01 forced-window hint points at a blocked tool, F12-02
 * delayed observability withholds alerts silently), 1 low (F12-03 two published
 * authorities have no caller).
 */
const prompt = loadPrompt('consequences/cross-system/12-observation-alerts-and-agent-accountability.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every alert names cause, severity, affected ids, deadline and an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts/ }).click();
    const alerts = page.getByRole('region', { name: 'Journal alerts' });
    await expect(alerts).toBeVisible();
    // The tab is real and honest: either alerts with fields or the empty line.
    await expect(
      alerts.getByText(/No alerts\.|severity|enabling/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a row shows a severity, an id, a message and a tool at most - no cause, no deadline, no affected-ids list and no progression (report; AlertObservation already carries data, requires, remainingActions, deadlineDay, lossPerDayCents, responseScore and confidence, and gate 6 shows the main damage classes do resolve)',
    );
    await expect(alerts.getByText(/affected ids/i).first()).toBeVisible();
  });

  test('The enabling action resolves to a tool the player can actually use.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the journal opens the named tool without checking it against the installed tool list, so a tool the run does not allow still renders a button (report; boot-time assertRegisteredToolsInstalled validates references, but F12-03: the strict validator and buildBriefing have no live caller)',
    );
    await expect(
      page.getByRole('button', { name: /enabling action/i }),
    ).toBeVisible();
  });

  test('Truncation never silently drops a critical alert.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The truncation mechanism is real and states its counts.
    await page.getByRole('button', { name: /^notices/ }).click();
    await expect(page.getByText(/notices/).first()).toBeVisible();
    await expect(page.getByText(/showing \d+ of \d+/).first()).toBeVisible();
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal alerts' }),
    ).toBeVisible();
    // Results: the prompt floor re-injects critical alerts, enabling tools and
    // the nearest deadlines, and reports the dropped ids and tools.
    await expect(page.getByText(/dropped|folded|more alerts/i).first()).toBeVisible();
  });

  test('Duplicate notices for one event appear once.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: duplicates are dropped silently by orderAlerts - there is no parent row with a count, so the inbox understates the event count (report; uniqueNoticeId keeps one stable id per event engine-side)',
    );
    await expect(page.getByText(/appears once|notices folded/i).first()).toBeVisible();
  });

  test('A domain refusal reads as a rule with a retry path, not a crash.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Inbox' }).click();
    await expect(office.getByRole('tabpanel')).toBeVisible();
    test.fail(
      true,
      'gap: the inbox row prints the raw refusal code in a badge and no retry path is offered; the rule wording exists only in the outcome banner after the call (report; gate 8 passes - classifyToolError keeps registered domain codes with harness:false so a refusal is retryable)',
    );
    await expect(office.getByText(/rule, not a crash/i).first()).toBeVisible();
  });

  test('An ignored warning still settles the same consequence on the record.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^turns/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal turns' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no resolved-alert row keeps the consequence that settled after the warning, and there is no ignored-path view (report; gate 8 passes - the gates and Night postings read persisted state, not the alert list, so ignoring a warning cannot change settlement)',
    );
    await expect(page.getByText(/ignored warning/i).first()).toBeVisible();
  });

  test('Deadlines and warnings survive the year boundary until resolved.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^deadlines/ }).click();
    // Deadlines are real, with a day count, severity and affected count.
    await expect(
      page.getByText(/No deadlines\.|in \d+d|\d+d late/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no carried-warning card exists - deadlines come from the current TurnContext and the year-boundary panel carries finance rows only (report; gate 5 passes - deadlines recompute from persisted due year/day with year-aware absolute days)',
    );
    await expect(page.getByText(/carried from last year/i).first()).toBeVisible();
  });

  test('No raw alert code, tool name or entity id appears on the inbox row; the technical code lives one layer down in the detail.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Inbox' }).click();
    await expect(office.getByRole('tabpanel')).toBeVisible();
    test.fail(
      true,
      'gap: the inbox row prints the raw tool name and result code as badges, with no expandable detail layer holding the technical code',
    );
    await expect(
      office.getByRole('button', { name: /technical details/i }),
    ).toBeVisible();
  });

  test('The enabling action is a picker when several tools qualify, and an unavailable tool shows its reason instead of disappearing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the alerts tab has no enabling-action picker - one tool is rendered as a plain button with no availability state (report; F12-03: the strict tool-reference validator is published but never called)',
    );
    await expect(
      page.getByRole('combobox', { name: /enabling action/i }),
    ).toBeVisible();
  });

  test('The alert detail states cost and consequence of inaction before the action, and the journal records the outcome after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no alert detail drawer - the row is inline in the tab and states no cost or consequence of inaction before its action (report; F12-01: the forced-window alert advertises sell_spot, which the dispatcher blocks once the run is bankrupt)',
    );
    await expect(page.getByText(/inaction/i).first()).toBeVisible();
  });

  test('Dismissing an alert does not clear it; it resolves only when the underlying state changes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no read/dismiss control and no resolved state - an alert leaves the list only when the engine feed drops it (report; gate 9 notes the alert list is derived, not persisted, so it cannot double-count)',
    );
    await expect(page.getByText(/resolves only when/i).first()).toBeVisible();
  });

  test('The inbox and deadline wall fit 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Inbox' }).click();
    await expect(office.getByRole('tabpanel')).toBeVisible();
    // The inbox as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no deadline wall to lay out at 360 px - only the journal deadlines tab exists',
    );
    await expect(office.getByText(/deadline wall/i).first()).toBeVisible();
  });
});
