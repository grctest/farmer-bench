import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  advanceSession,
  closeAction,
  createSession,
  openOffice,
  openTray,
  runAction,
  stopSession,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Deadline-horizon farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Deadline Rail on the farm desk, the
 * calendar view, the obligation detail sheet, the "next 60 days" summary, and
 * journal lines when a deadline is added, paid or missed. A severe banner when
 * a deadline is inside its last actionable day.
 *
 * Analysis (Partially supported): the observation publishes near-term
 * payables, named lease, insurance and contract deadlines inside a 60-day
 * horizon and the RMA cutoff, and the HUD badge, Farm Desk queue, Journal
 * deadlines tab and Finance obligations list render them with engine
 * days-remaining and enabling tools; but there is no urgency-grouped rail, no
 * separated long horizon, no last-actionable-day label, no reminder or window
 * control, and named deadlines more than a week late are dropped.
 *
 * Results (prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer):
 * PASS WITH FINDINGS; findings 3 medium, 4 low - the two-horizon design is
 * real (3-day payables, 60-day named deadlines, the RMA Dec 10 cutoff always
 * present), but overdue payables are dropped from the payable wall so
 * `overdueCents` is structurally zero (D-02), one obligation can be overdue in
 * `deadlines` and upcoming in `cashFlow` near year end (D-03), and several
 * actionable deadlines carry no enabling tool (D-01).
 */
const prompt = loadPrompt('extra-prompts/observability/05-deadline-horizon-farmer.md');

/** The engine's deadline rows for the open farm, straight from the session. */
async function engineDeadlines(
  page: Page,
): Promise<readonly Record<string, unknown>[]> {
  const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
  const response = await page.request.get(
    `/api/sessions/${encodeURIComponent(sessionId)}`,
  );
  expect(response.ok(), 'the session detail answers').toBe(true);
  const body = (await response.json()) as {
    data: { context: { deadlines: readonly Record<string, unknown>[] } };
  };
  return body.data.context.deadlines;
}

/** Open the Journal on its deadlines tab and return the deadlines panel. */
async function deadlinesPanel(page: Page) {
  await openTray(page, 'Journal');
  await page.getByRole('button', { name: /^deadlines/ }).click();
  const panel = page.getByRole('region', { name: 'Journal deadlines' });
  await expect(panel).toBeVisible();
  return panel;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The rail shows both the short payable window and the long named-deadline horizon without dropping the long ones.', async ({
    page,
  }) => {
    await startFarm(page);
    const published = await engineDeadlines(page);
    expect(published.length, 'the engine publishes deadlines').toBeGreaterThan(
      0,
    );
    // The HUD pins the nearest deadline with the engine's own days value.
    const dated = published
      .filter((row) => typeof row['daysUntil'] === 'number')
      .sort(
        (left, right) =>
          (left['daysUntil'] as number) - (right['daysUntil'] as number),
      );
    const nearest = dated[0];
    expect(nearest, 'at least one deadline carries daysUntil').toBeDefined();
    const days = nearest?.['daysUntil'] as number;
    const badge = page.locator('[title^="Nearest deadline"]');
    await expect(badge).toBeVisible();
    await expect(badge).toContainText(
      days < 0 ? `${-days}d late` : `in ${days}d`,
    );
    // The Journal deadlines tab renders every published row, with the
    // engine's count on the tab, and days derived from the due day.
    const panel = await deadlinesPanel(page);
    await expect(
      page.getByRole('button', {
        name: new RegExp(`^deadlines \\(${published.length}\\)`),
      }),
      'the tab count is the engine total',
    ).toBeVisible();
    await expect(panel.locator('li')).toHaveCount(
      Math.min(published.length, 10),
    );
    await expect(
      panel.getByText(/in \d+d|\d+d late|date not published/).first(),
    ).toBeVisible();
    // Results (stage 5): the merged slice is sorted by days remaining and the
    // RMA cutoff is always included, however far out it falls.
    const daysLeft = published
      .map((row) => row['daysUntil'])
      .filter((value): value is number => typeof value === 'number');
    expect(daysLeft, 'the merged deadline slice is sorted').toEqual(
      [...daysLeft].sort((left, right) => left - right),
    );
    expect(
      published.find((row) => row['id'] === 'insurance:rma:dec10_cutoff'),
      'the long-horizon RMA cutoff is never dropped',
    ).toBeDefined();
    // Results (stage 3): cash flow keeps its own 14-day horizon beside the
    // 3-day payable window.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const context = await turnContext(page.request, sessionId);
    expect(
      (context as unknown as { cashFlow?: { horizonDays?: number } }).cashFlow
        ?.horizonDays,
      'cash flow keeps its own 14-day horizon',
    ).toBe(14);
    test.fail(
      true,
      'gap: deadlines are one flat capped list with no Due now / This week / Next 60 days groups and no short/long/both window selector; named deadlines are filtered to daysUntil >= -7 so a long-horizon item past the 60-day cap, or a missed notice older than a week, never reaches the player (results D-04: the merge has no lower bound or cap)',
    );
    await expect(page.getByRole('heading', { name: 'Due now' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Next 60 days' }),
    ).toBeVisible();
  });

  test('A lease notice and the RMA cutoff appear well before their action deadline in a seeded run. - RMA cutoff', async ({
    page,
  }) => {
    await startFarm(page);
    const published = await engineDeadlines(page);
    const cutoffRow = published.find(
      (row) => row['id'] === 'insurance:rma:dec10_cutoff',
    );
    expect(cutoffRow, 'the RMA cutoff is published').toBeDefined();
    expect(
      Number(cutoffRow?.['daysUntil']),
      'the cutoff sits far beyond the 60-day window and is still published',
    ).toBeGreaterThan(60);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const obligations = office.getByRole('list', {
      name: 'Upcoming obligations',
    });
    await expect(obligations).toBeVisible();
    const cutoff = obligations
      .locator('li')
      .filter({ hasText: 'Insurance Claim Cutoff' })
      .first();
    await expect(cutoff, 'the RMA cutoff is on the list').toBeVisible();
    // The cutoff is published long before it is actionable: a positive
    // days-remaining value derived from its due day, and its next tool.
    await expect(cutoff).toContainText(/\d+d/);
    await expect(cutoff).not.toContainText(/late/);
    await expect(cutoff).toContainText(/report_crop_loss|Report/i);
    // Results (stage 6): the cutoff names `report_crop_loss` as its enabling
    // action, so the far-out item is actionable, not just visible.
    expect(
      cutoffRow?.['enablingTool'],
      'the cutoff names its enabling action',
    ).toBe('report_crop_loss');
  });

  test('A lease notice and the RMA cutoff appear well before their action deadline in a seeded run. - lease notice', async ({
    page,
  }) => {
    await startFarm(page);
    const published = await engineDeadlines(page);
    const notice = published.find((row) =>
      String(row['kind'] ?? '').includes('lease'),
    );
    // The lease deadlines the engine does publish reach the player...
    expect(notice, 'the engine publishes a lease deadline').toBeDefined();
    expect(typeof notice?.['daysUntil']).toBe('number');
    // ...and the Journal renders the named deadlines it receives.
    const panel = await deadlinesPanel(page);
    await expect(
      panel.getByText(/in \d+d|\d+d late|date not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lease notice is a named deadline at the 60-day horizon edge - beyond it the projection drops it, and the flat list has no long-horizon group or lead-time line, so an early notice is never shown as early',
    );
    await expect(panel.getByText('Lease Notice')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Named deadlines' }),
    ).toBeVisible();
  });

  test('Every deadline names the action that discharges it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Obligations' }),
    ).toBeVisible();
    const obligations = office.getByRole('list', {
      name: 'Upcoming obligations',
    });
    await expect(obligations).toBeVisible();
    // The cutoff row names its enabling tool (as a chip or an action button).
    const cutoff = obligations
      .locator('li')
      .filter({ hasText: 'Insurance Claim Cutoff' })
      .first();
    await expect(cutoff).toContainText(/\d+d/);
    await expect(cutoff).toContainText(/report_crop_loss|Report/i);
    test.fail(
      true,
      'gap: a row names its enabling tool only as a raw mono id or a bare button, deadlines whose engine row has no enabling tool render nothing at all (the premium due row), and there is no per-deadline detail naming the step and its consequence (results D-01: insurance premium deadlines and certification expiry are pushed without a tool argument)',
    );
    await expect(
      obligations.getByText(/no action/i).first(),
    ).toBeVisible();
    // Results (stage 6): every actionable deadline names a tool - premium and
    // certification rows currently arrive with an enablingTool of undefined.
    const premium = (await engineDeadlines(page)).find((row) =>
      /insurance:.*premium_due|certification:.*:expiry/.test(
        String(row['id']),
      ),
    );
    expect(
      premium?.['enablingTool'],
      'a premium or certification deadline names the step that discharges it',
    ).toBeTruthy();
  });

  test('Discharging an obligation updates the rail and the cash figure.', async ({
    page,
  }) => {
    await startFarm(page);
    const panel = await deadlinesPanel(page);
    const row = panel.locator('li').first();
    await expect(row, 'a deadline row is on the rail').toBeVisible();
    const before = await row.innerText();
    // The cash figure the rail would have to update is published in the HUD.
    await expect(page.getByText(/\$[\d,]+ cash/).first()).toBeVisible();
    test.fail(
      true,
      'gap: deadline rows are read-only - no pay, renew, renegotiate or dismiss verb is wired to a deadline, so nothing can discharge one and neither the rail nor the cash figure can update from it (results D-07: a named lease-rent deadline does not even clear on early payment)',
    );
    await expect(
      page.getByRole('button', {
        name: /^Pay (this|the) (deadline|obligation)/i,
      }),
    ).toBeVisible();
    await expect(panel.getByText(before)).toBeHidden();
  });

  test('An obligation with no engine date reads "date not reported" instead of a guessed day.', async ({
    page,
  }) => {
    await startFarm(page);
    const panel = await deadlinesPanel(page);
    await expect(panel).toBeVisible();
    test.fail(
      true,
      'gap: the undated state is worded "date not published" in the journal, and "undated" / "due date not published" on the finance desk; the prompt\'s "date not reported" state does not exist, and no undated obligation is seeded to show it',
    );
    await expect(panel.getByText('date not reported')).toBeVisible();
  });

  test('A missed deadline remains visible with its consequence and recovery action.', async ({
    page,
  }) => {
    await startFarm(page);
    const panel = await deadlinesPanel(page);
    await expect(panel).toBeVisible();
    await expect(
      panel.getByText(/in \d+d|\d+d late|date not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no missed-deadline state - negative days are only styled "Nd late" in the list, with no penalty text, consequence, or recovery action, and named deadlines older than seven days late are dropped entirely (results D-02: overdue payables are excluded from the payable wall, so overdueCents is structurally zero; results D-04: the named group stops at -7 while the near-term group has no lower bound)',
    );
    await expect(panel.getByText(/missed/i).first()).toBeVisible();
    await expect(panel.getByText(/recover/i).first()).toBeVisible();
  });

  test('Paying, renewing or renegotiating ends in an in-dialog receipt and the rail item updates on the same screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /Move the clock/ }).click();
    const receipt = await runAction(page, 'advance-phase');
    expect(receipt).toMatch(/That is done/);
    await closeAction(page);
    test.fail(
      true,
      'gap: the generic action dialog receipts a chore, but no deadline offers pay, renew or renegotiate, and no rail item has a receipt or updates in place',
    );
    await expect(
      page.getByRole('dialog', { name: /obligation/i }),
    ).toBeVisible();
  });

  test('Amounts are bounded by the outstanding balance, unit-labelled and defaulted; days remaining are derived from the due day; "date not reported" is never shown as a day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const kpis = office.locator('dl[aria-label="Desk key figures"]');
    await expect(kpis).toBeVisible();
    await expect(kpis).toContainText('Cash');
    await expect(kpis).toContainText(/\$/);
    // Amounts on the obligation rows are money with a unit, never bare.
    const obligations = office.getByRole('list', {
      name: 'Upcoming obligations',
    });
    const rowText = await obligations.locator('li').first().innerText();
    expect(rowText).toMatch(/\$\d|\d+d|late|undated/);
    test.fail(
      true,
      'gap: no deadline payment form exists, so the amount bound, its default to the outstanding balance and its unit label cannot be exercised; only the read-only obligation list is rendered (results D-03: the same obligation is pinned to the current year in deadlines but rolled forward in cashFlow, so its due day can contradict itself near year end)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /amount/i }),
    ).toBeVisible();
  });

  test('At 360 px the rail stacks into a list with no page overflow, targets are 44 px, and axe is clean for serious/critical issues with the sheet open.', async ({
    page,
  }) => {
    await startFarm(page);
    await deadlinesPanel(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no deadline detail sheet, and the journal controls are 24-32 px tall (Button h-7/h-8), below the 44 px target',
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

  test('A test names the horizon: a lease notice seeded well before its deadline appears in the long group, and missing the last actionable day leaves an overdue item rather than deleting it.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-horizon',
    });
    try {
      const deadlinesOf = async () => {
        const context = (await turnContext(
          page.request,
          sessionId,
        )) as unknown as {
          deadlines?: readonly Record<string, unknown>[];
        };
        return context.deadlines ?? [];
      };
      const cutoffOf = (
        rows: readonly Record<string, unknown>[],
      ): Record<string, unknown> | undefined =>
        rows.find((row) => row['id'] === 'insurance:rma:dec10_cutoff');
      const before = cutoffOf(await deadlinesOf());
      expect(before, 'the RMA cutoff is on the horizon').toBeDefined();
      const daysBefore = before?.['daysUntil'] as number;
      expect(daysBefore).toBeGreaterThan(0);
      // A day passes: the same item must survive with one day less, never
      // disappear, because its days are derived from the engine due day.
      await advanceSession(page.request, sessionId, 'day');
      const after = cutoffOf(await deadlinesOf());
      expect(after, 'the deadline is not deleted after a day').toBeDefined();
      expect(after?.['daysUntil'] as number).toBe(daysBefore - 1);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no long-horizon group, so a lease notice seeded 200 days out never appears; an overdue item is only a negative number in the flat list, and named deadlines vanish after seven days late',
    );
    await expect(
      page.getByRole('heading', { name: 'Next 60 days' }),
    ).toBeVisible();
    await expect(page.getByText(/overdue/i).first()).toBeVisible();
  });
});
