import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceDay,
  advanceSession,
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * No-op / subsistence control farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm summary's day strip with an "idle"
 * card, the Finance desk's settlement ticket, the Integrity desk's score
 * floor, and the Day recap. The idle card explicitly says "nothing done today
 * - the Night still ran."
 *
 * Analysis (Partially supported): advancing is easy and a Night summary (net,
 * postings, work orders) reaches the day recap and boundary receipt, but there
 * is no idle card, no per-posting settlement ticket with once-only markers or
 * order numbers, no upkeep-debt view, no score floor with both NAV bases, no
 * terminal card with the day and liquidation, and the multi-day stepper
 * defaults to 2, so a player who does nothing sees that something happened but
 * not what the farm's own books did.
 *
 * Results (prompt_results/testing-readiness/noop-subsistence-control-farmer):
 * the control behaves as designed, no High or Medium defect; 4 low findings -
 * N-10-01 the no-op result envelope drops NAV basis, outcome and bankruptcy
 * reason, N-10-02 the control never exercises persistence, N-10-03 reflect and
 * multi-day sleep are never exercised, N-10-04 the committed reference artifact
 * still says ruleset "standard". The committed no-op floor for seed 1 is NAV
 * 12,083,605 cents against a 35,110,638-cent opening.
 */
const prompt = loadPrompt('testing_prompts/10-noop-subsistence-control-farmer.md');

/** The farm office on one desk. */
async function openDesk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/**
 * The payload of one tool call, read back from the session inbox (the inbox
 * keeps every result, read-only and write alike).
 */
async function callTool(
  page: Page,
  name: string,
  args: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    const result = await submitTurn(page.request, sessionId, [{ name, args }]);
    expect(result.ok, `${name} should answer: ${result.code}`).toBe(true);
    const detail = await sessionDetail(page.request, sessionId);
    const inbox = (detail.inbox ?? []) as readonly {
      tool?: string;
      raw?: string;
    }[];
    const entry = [...inbox].reverse().find((row) => row.tool === name);
    const parsed = JSON.parse(entry?.raw ?? '{}') as {
      data?: Record<string, unknown>;
    };
    return parsed.data ?? (parsed as Record<string, unknown>);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every irreversible or expensive action has a preview and a confirmation (the advance previews its settlement).', async ({
    page,
  }) => {
    await startFarm(page, { days: 3 });
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    // The advance is confirmed, and the button names the days it simulates.
    await expect(
      sleep.getByRole('button', { name: /^Sleep \d+ day/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the advance is confirmed but not previewed - no expected settlement lines and no runway after are shown before confirmation',
    );
    await expect(sleep.getByText(/This Night will settle/i)).toBeVisible();
  });

  test('Every phase of every advanced day commits a snapshot with no skipped tick.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    // The commit chain is published with its save cursor.
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    // Engine authority: four phase advances from Morning land on the next
    // Morning, with the day incremented exactly once.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await turnContext(page.request, sessionId);
      expect(before.session.phase).toBe('morning');
      for (let step = 0; step < 4; step += 1) {
        await advanceSession(page.request, sessionId, 'phase');
      }
      const after = await turnContext(page.request, sessionId);
      expect(after.session.phase, 'a full round of phases returns to Morning').toBe(
        'morning',
      );
      expect(after.session.day, 'exactly one day passed').toBe(
        before.session.day + 1,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Each Night posting appears exactly once, in the documented order.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    // The Night close is shown as its fixed-order rows with the settled totals.
    await expect(recap.getByText('Night close · fixed order')).toBeVisible();
    await expect(recap.getByText(/Settled on day \d+/)).toBeVisible();
    await expect(recap.getByText(/posting\(s\)/)).toBeVisible();
    test.fail(
      true,
      'gap: the recap publishes net, revenue, expenses and a posting count (day-recap-dialog.tsx:54-59), not one row per posting with its amount, once-only marker and order number - the integrity desk says "Not published as a per-obligation receipt" (integrity-desk.tsx:575-580)',
    );
    await expect(recap.getByText(/1 Insurance premium/)).toBeVisible();
    await expect(recap.getByText(/once/).first()).toBeVisible();
  });

  test('Upkeep debt and its haircut are visible as they accrue.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Equipment');
    await expect(office.getByText(/Upkeep/).first()).toBeVisible();
    // Engine authority: the upkeep read publishes the debt ledger and levels.
    const upkeep = await callTool(page, 'get_upkeep');
    expect(
      typeof upkeep['reserveCents'],
      'the reserve estimate is published',
    ).toBe('number');
    expect(
      typeof upkeep['deferredCount'],
      'the deferred count is published',
    ).toBe('number');
    expect(upkeep['debtLevels'], 'the debt levels are published').toBeDefined();
    test.fail(
      true,
      'gap: upkeep debt points and the haircut are engine-side only - the Equipment desk shows upkeep as a plan line (equipment-desk.tsx:2024-2057) and no view shows debt points, the haircut or the next accrual',
    );
    await expect(office.getByText(/debt points/i).first()).toBeVisible();
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
  });

  test('The bankruptcy reason matches across the dispatcher, the snapshot and the score.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Integrity');
    // The integrity desk publishes its guard state and findings.
    await expect(office.getByText('Guard state').first()).toBeVisible();
    test.fail(
      true,
      'gap: N-10-01 (Low) - the no-op result envelope drops navBasis, outcome and bankruptcyReason (dispatcher-scripted.ts:99-110); the UI shows the bankruptcy reason only inside the ledger card, without the day, the liquidation summary or a positive "not terminal" state',
    );
    await expect(
      office.getByText(/Not terminal - the farm is solvent/i),
    ).toBeVisible();
    await expect(office.getByText(/NAV forced liquidation/i)).toBeVisible();
  });

  test('The score floor shows both NAV bases and is reproducible for the same seed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Integrity');
    await expect(office.getByText(/NAV residual/i).first()).toBeVisible();
    // Engine authority: the same seed advances to the same cash and day.
    const left = await createSession(page.request, { seed: '1' });
    const right = await createSession(page.request, { seed: '1' });
    try {
      await advanceSession(page.request, left.sessionId, 'day');
      await advanceSession(page.request, right.sessionId, 'day');
      const a = await sessionDetail(page.request, left.sessionId);
      const b = await sessionDetail(page.request, right.sessionId);
      expect(
        a.context?.session.day,
        'the same seed reaches the same day',
      ).toBe(b.context?.session.day);
      expect(
        a.context?.finance?.cashCents,
        'the same seed settles the same cash',
      ).toBe(b.context?.finance?.cashCents);
    } finally {
      await stopSession(page.request, left.sessionId);
      await stopSession(page.request, right.sessionId);
    }
    test.fail(
      true,
      'gap: navBasis is not on FinanceView (protocol.ts:1031-1036), so the HUD cannot say whether its net worth is holding or forced and the two bases are never shown side by side',
    );
    await expect(office.getByText(/NAV holding/i).first()).toBeVisible();
    await expect(office.getByText(/floor, not a strategy/i)).toBeVisible();
  });

  test('The archive closes cleanly.', async ({ page }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    // The history desk publishes the save cursor and commit total.
    await expect(office.getByText(/Save cursor: snapshot/)).toBeVisible();
    test.fail(
      true,
      'gap: N-10-02 (Low) - the no-op control is built without a run store and never commits a phase (dispatcher-scripted.ts:74-98), so snapshots, run store and archive closing cannot be observed from it, and the UI reports no archive seal',
    );
    await expect(office.getByText(/archive .*sealed/i)).toBeVisible();
  });

  test('No posting id, phase code or raw tool name appears on the card or ticket; postings read in plain words with their order number.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no settlement ticket with plain-word posting rows and order numbers - the recap shows a net and a count, and the ledger card lists ids and memos (integrity-desk.tsx:548-570)',
    );
    await expect(recap.getByText(/^1\.?\s+Insurance/)).toBeVisible();
    await expect(recap.getByText(/^2\.?\s+Payroll/)).toBeVisible();
  });

  test('The day advance is bounded to the season and defaulted to 1, and every money figure is unit-labelled and tabular.', async ({
    page,
  }) => {
    await startFarm(page, { days: 3 });
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    // Bounded: with a 3-day season the stepper is pinned before the horizon.
    await expect(sleep.getByText(/Pinned to the season end/)).toBeVisible();
    await expect(sleep.getByText(/\$\d|money|\d+\s*days?/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the multi-day stepper defaults to 2 (day-clock.tsx:144), not the prompt\'s 1',
    );
    await expect(sleep.getByText(/^1 day$/)).toBeVisible();
  });

  test('Each ticket row is marked once-only with its order, and an uncomputed value reads "unavailable" or "pending", never zero.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: no per-row ticket exists to carry a once-only marker or an order number, and a skipped posting has no "pending - not settled" state (the recap only shows the settled net)',
    );
    await expect(recap.getByText(/pending - not settled/i).first()).toBeVisible();
    await expect(recap.getByText(/once/i).first()).toBeVisible();
  });

  test('The advance shows the expected settlement and runway after before it is confirmed, and the ticket stays until dismissed.', async ({
    page,
  }) => {
    await startFarm(page, { days: 3 });
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    // The dialog describes the boundary and the wake day before confirming.
    await expect(sleep.getByText(/Night is not interactive/)).toBeVisible();
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the advance preview describes the boundary in prose only (day-clock.tsx:164-167) - no expected postings with last-known amounts, no runway after, and no ticket kept until dismissed',
    );
    await expect(sleep.getByText(/This Night will settle/i)).toBeVisible();
    await expect(sleep.getByText(/runway after/i)).toBeVisible();
  });

  test('The idle card and ticket are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no idle card at all ("You did nothing today. The farm still ran its books."), so it has no keyboard path, and the settlement ticket does not exist to be axe-checked',
    );
    await expect(
      page.getByRole('region', { name: /idle/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /start farming/i }),
    ).toBeVisible();
    await axeClean(page);
  });
});
