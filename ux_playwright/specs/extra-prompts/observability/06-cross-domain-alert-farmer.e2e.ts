import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  closeAction,
  openOffice,
  openTray,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, previewThenConfirm } from '../../../support/probes.ts';

/**
 * Cross-domain-alert farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Alert Tray on the farm desk, the
 * severity groups, the alert detail sheet, the zone map highlight for spatial
 * alerts, and the day-recap alert summary. A quiet banner when a newly active
 * domain raises its first alert.
 *
 * Analysis (Partially supported): the engine already fans every domain into
 * one severity-ordered list and the Guided Farm orders and de-duplicates it in
 * the journal, but there is no Alert Tray: no severity groups with counts, no
 * source attribution beyond `kind`, no duplicates inspection, no late-domain
 * banner, no per-feed view, no acknowledge, and no cap rule beyond "Showing 10
 * of N".
 *
 * Results (prompt_results/agent-extra-readiness/observability/cross-domain-alert-farmer):
 * PASS WITH FINDINGS; findings 4 medium, 1 low - the fan-in is broad (~40
 * feeds), deterministic and severity-sorted, and late-activating domains are
 * recomputed from current state each build; but the observation list is never
 * de-duplicated (A-01), the merged list cannot carry the critical tier because
 * zone criticality is downgraded to high (A-02), inferred enabling tools are
 * not validated (A-03), the prompt path is seedless (A-04) and the list is
 * uncapped (A-05).
 */
const prompt = loadPrompt('extra-prompts/observability/06-cross-domain-alert-farmer.md');

/** Open the Journal on its alerts tab and return the alerts panel. */
async function alertsPanel(page: import('@playwright/test').Page) {
  await openTray(page, 'Journal');
  await page.getByRole('button', { name: /^alerts/ }).click();
  const panel = page.getByRole('region', { name: 'Journal alerts' });
  await expect(panel).toBeVisible();
  return panel;
}

/** The engine's alert total, from the tab's own count. */
async function alertTotal(
  page: import('@playwright/test').Page,
): Promise<number> {
  const label = await page.getByRole('button', { name: /^alerts/ }).innerText();
  return Number(/\((\d+)\)/.exec(label)?.[1] ?? 0);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Critical alerts always appear above warnings, which appear above information.', async ({
    page,
  }) => {
    await startFarm(page);
    const panel = await alertsPanel(page);
    const rows = await panel
      .locator('li')
      .evaluateAll((all) => all.map((row) => row.textContent ?? ''));
    const rank = (text: string): number =>
      /critical/i.test(text)
        ? 0
        : /high/i.test(text)
          ? 1
          : /medium/i.test(text)
            ? 2
            : /low/i.test(text)
              ? 3
              : 4;
    const ranks = rows.map(rank);
    expect(
      ranks,
      'every critical row comes before warnings and info',
    ).toEqual([...ranks].sort((left, right) => left - right));
    const total = await alertTotal(page);
    expect(rows.length, 'the list is capped at 10').toBeLessThanOrEqual(10);
    expect(
      rows.length,
      'a deduped list is never longer than the engine total',
    ).toBeLessThanOrEqual(total);
    // Results (stage 4): the engine's merge is ordered by `alertPriority`
    // (critical 0, high 1, medium 2, low 3, unknown 4) then id, applied again
    // after the final merge.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const context = await turnContext(page.request, sessionId);
    const alerts =
      (
        context as unknown as {
          alerts?: readonly { id?: string; severity?: string }[];
        }
      ).alerts ?? [];
    expect(
      alerts.length,
      'the engine publishes the merged alert list',
    ).toBeGreaterThan(0);
    const priority = (severity: string | undefined): number =>
      severity === 'critical'
        ? 0
        : severity === 'high'
          ? 1
          : severity === 'medium'
            ? 2
            : severity === 'low'
              ? 3
              : 4;
    const priorities = alerts.map((alert) => priority(alert.severity));
    expect(
      priorities,
      'the merged list is severity-sorted',
    ).toEqual([...priorities].sort((left, right) => left - right));
    for (let index = 1; index < alerts.length; index += 1) {
      if (priorities[index] !== priorities[index - 1]) continue;
      expect(
        String(alerts[index - 1]?.id) <= String(alerts[index]?.id),
        'ties keep deterministic id order',
      ).toBe(true);
    }
    // The Farm desk queue is the second surface the same alerts reach.
    await page.getByRole('tab', { name: /^Home/ }).click();
    await expect(
      page.getByRole('heading', { name: /^Needs you/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: severity is only a band in the journal list - there are no severity groups with counts, and the Farm desk "Needs you" queue orders alerts by arrival index (urgency 200 + index), so a critical arriving late can sit below routine rows (results A-02: zone criticality is downgraded to high, so the critical bucket is unreachable)',
    );
    await expect(
      page.getByRole('heading', { name: /^Critical/ }),
    ).toBeVisible();
    const firstRow = page.getByRole('listitem').first();
    await expect(firstRow).toContainText(/critical/i);
  });

  test('Duplicate ids collapse into one row and the distinct alerts behind them remain inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const panel = await alertsPanel(page);
    const identities = await panel.locator('li').evaluateAll((all) =>
      all
        .map(
          (row) =>
            row.querySelector('span.font-mono')?.textContent?.trim() ?? '',
        )
        .filter((identity) => identity.length > 0),
    );
    expect(
      new Set(identities).size,
      'the journal keeps one row per alert identity',
    ).toBe(identities.length);
    test.fail(
      true,
      'gap: the journal collapses same-id alerts into one row, but no surface shows the merged ids behind a row (no duplicates view, no split), and the farm desk merges by enabling tool with only a "+N more" suffix (results A-01: only the prompt de-duplicates - get_observation concatenates the feeds and can return the same id twice)',
    );
    await expect(page.getByText(/One problem, \d+ reports/)).toBeVisible();
  });

  test('A critical alert from a domain that activates late appears in the merged tray in a seeded run.', async ({
    page,
  }) => {
    await startFarm(page);
    await alertsPanel(page);
    test.fail(
      true,
      'gap: there is no late-domain banner and no per-domain feed grouping, and the seeds cannot activate a new domain mid-run from the Guided Farm UI, so a late critical cannot be distinguished from an early one (results A-04: the inline prompt observation is seedless, so seed- and weather-dependent late-seam alerts differ from the tool result)',
    );
    await expect(page.getByText(/now active - first alert/)).toBeVisible();
  });

  test('Every critical alert names its resolving tool.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const critical = office
      .locator('ul > li')
      .filter({ has: office.getByText('critical', { exact: true }) });
    const count = await critical.count();
    for (let index = 0; index < count; index += 1) {
      const row = critical.nth(index);
      const named = await row
        .locator('button:has-text("Open "), span.font-mono')
        .count();
      expect(
        named,
        'a critical alert row names an enabling tool or action',
      ).toBeGreaterThan(0);
    }
    test.fail(
      true,
      'gap: a critical row names a tool at best as a raw mono id (or nothing when the feed publishes none), and there is no alert detail sheet with the cause, source feed and resolving action (results A-02: no merged alert can even carry the critical tier; results A-03: an inferred enabling tool is not validated against the registry)',
    );
    await expect(page.getByRole('dialog', { name: /alert/i })).toBeVisible();
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const context = await turnContext(page.request, sessionId);
    const alerts =
      (
        context as unknown as {
          alerts?: readonly { severity?: string; enablingTool?: string }[];
        }
      ).alerts ?? [];
    const criticalAlerts = alerts.filter(
      (alert) => alert.severity === 'critical',
    );
    expect(
      criticalAlerts.length,
      'the merged list can carry a critical alert',
    ).toBeGreaterThan(0);
    for (const alert of criticalAlerts) {
      expect(
        alert.enablingTool,
        'a critical alert names its resolving tool',
      ).toBeTruthy();
    }
  });

  test('Any cap on the merged tray is disclosed with the number and rule of what was cut.', async ({
    page,
  }) => {
    await startFarm(page);
    const panel = await alertsPanel(page);
    const total = await alertTotal(page);
    if (total > 10) {
      await expect(
        panel.getByText(`Showing 10 of ${total} alerts.`),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the alerts tab caps at 10 and only says "Showing 10 of N alerts." with no rule, the "Needs you" queue caps at 6 with "N more waiting" and no rule, and the merged tray has no footer at all (results A-05: the observation alert list itself is uncapped)',
    );
    await expect(
      page.getByText(/highest severity first|by severity/i),
    ).toBeVisible();
  });

  test('The merged counts reconcile with the per-feed counts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const tabs = page.getByRole('region', { name: /Journal/ });
    await expect(tabs.first()).toBeVisible();
    // Each feed tab publishes its own count today.
    await expect(page.getByRole('button', { name: /^alerts \(\d+\)/ })).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^deadlines \(\d+\)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no merged severity header with counts ("2 critical, 5 warnings, 9 info"); the journal only shows one total per feed tab, so nothing can be reconciled',
    );
    await expect(
      page.getByText(/\d+ critical, \d+ warnings?/),
    ).toBeVisible();
  });

  test('A filtered tray still shows the merged severity counts, so a hidden critical is never mistaken for a resolved one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByLabel('Journal filter').selectOption('money');
    await expect(
      page.getByRole('button', { name: /^alerts/ }),
      'the feed totals stay visible under a filter',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the filter leaves each feed tab total visible, but severity counts do not exist anywhere, so a filtered-out critical has no chip or header count to reveal it',
    );
    await expect(
      page.getByRole('button', { name: /critical \(\d+\)/ }),
      'a severity count chip reveals the hidden criticals',
    ).toBeVisible();
  });

  test('An acknowledged-but-unresolved alert stays visible as a dimmed row with its severity and its action.', async ({
    page,
  }) => {
    await startFarm(page);
    await alertsPanel(page);
    test.fail(
      true,
      'gap: there is no acknowledge verb on any alert row, so an acknowledged-but-unresolved state cannot exist; rows are only resolved by the engine',
    );
    await expect(
      page.getByRole('button', { name: /^Acknowledge/ }).first(),
    ).toBeVisible();
    await expect(page.getByText(/acknowledged, still open/i)).toBeVisible();
  });

  test('The detail sheet shows a receipt with before/after group counts and the cost of the resolving action.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /Move the clock/ }).click();
    await previewThenConfirm(page, { actionId: 'advance-phase' });
    await closeAction(page);
    test.fail(
      true,
      'gap: there is no alert detail sheet and no alert action; the only receipt is the generic action dialog receipt, which carries no before/after alert-group counts or resolving cost',
    );
    await expect(
      page.getByText(/group counts before and after/i),
    ).toBeVisible();
    await expect(
      page.getByRole('dialog', { name: /alert detail|alert/i }),
    ).toBeVisible();
  });

  test('No raw alert id, feed id or JSON appears in a row; ids live only in a technical-details disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Needs attention')).toBeVisible();
    test.fail(
      true,
      'gap: AlertRow prints "kind:id" directly in the row (game-ui.tsx) with no technical-details disclosure, and the same raw ids also appear on record link buttons',
    );
    await expect(office.getByText(/Technical details/i)).toBeVisible();
  });

  test('At 360 px the tray has no horizontal overflow, rows keep 44 px targets, and axe is clean with the detail sheet open.', async ({
    page,
  }) => {
    await startFarm(page);
    await alertsPanel(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no alert detail sheet, and alert row controls are 24-32 px tall, below the 44 px target',
    );
    await axeClean(page);
    const short = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });
});
