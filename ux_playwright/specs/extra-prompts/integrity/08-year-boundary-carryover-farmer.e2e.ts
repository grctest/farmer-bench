import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Year-boundary carryover farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Work Orders desk's Carry-over card, the
 * machine card, the finance lifecycle card, the day counter, and the Integrity
 * desk's boundary diff.
 *
 * Analysis (Partially supported): Partially supported - the engine carries
 * paused TTL, overdue bumps, machine holds and resume windows across day 365
 * on absolute run days, and the desk shows a carry-over table, but no
 * countdown states its own basis, cap or auto-cancel day, and the lifecycle
 * diff is absent.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/year-boundary-carryover):
 * overall Functional; 8 stages audited - carryover ages on absolute run days
 * and the overdue bump cap holds; findings 0 medium, 3 low (Y-01 legacy
 * fallback, Y-02 horizon reachability, Y-03 alert year fallback).
 */
const prompt = loadPrompt('extra-prompts/integrity/08-year-boundary-carryover-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every countdown states its cap and its day basis.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Year-boundary carry-over' }),
    ).toBeVisible();
    await expect(office.getByText(/Day basis:/)).toBeVisible();
    test.fail(
      true,
      'gap: the day basis is one desk-level line ("not published" or crop-year day N) and no countdown shows used of cap - the card only says the values are the engine\'s',
    );
    await expect(office.getByText(/of \d+ days used/)).toBeVisible();
  });

  test("A paused order's TTL continues across day 365.", async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Capacity', { exact: true })).toBeVisible();
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no paused order is shown with a TTL, and there is no day-basis clock to carry it across day 365; the carry-over card states paused days as a bare number',
    );
    await expect(page.getByText(/TTL continued/)).toBeVisible();
  });

  test('The overdue bump never exceeds its cap after the boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Capacity', { exact: true })).toBeVisible();
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no overdue card shows a bump level beside its cap, so the cap cannot be checked across the boundary; the carry-over table prints "x / cap" only when an order is carried',
    );
    await expect(page.getByText(/capped at \d+/)).toBeVisible();
  });

  test('A machine hold survives the boundary.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Capacity', { exact: true })).toBeVisible();
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: machine holds are only a row in a paused-order list, with no boundary comparison showing the hold survived and no release day',
    );
    await expect(page.getByText(/hold survived/)).toBeVisible();
  });

  test('A reset at the boundary is shown as a finding, not as normal expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Year-boundary carry-over' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no basis warning or reset finding exists - the card has no per-countdown basis to reset',
    );
    await expect(office.getByText(/will reset/)).toBeVisible();
  });

  test('No raw order id, scheduler key or JSON appears on the carry-over card; each countdown states used and remaining in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    const card = office
      .getByRole('heading', { name: 'Year-boundary carry-over' })
      .locator('..');
    await expect(card).toBeVisible();
    const text = await card.innerText();
    expect(text, 'no raw JSON on the carry-over card').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    await expect(card.getByText(/engine's values/)).toBeVisible();
    test.fail(
      true,
      'gap: the card prints raw order ids as row headers when orders exist and states no used/remaining countdown in words',
    );
    await expect(card.getByText(/of \d+ days used/)).toBeVisible();
  });

  test('The day counter shows the absolute day and the crop-year day together, before and after the boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // Results (stage 5): the clock is continuous across the boundary
    // (clockAtTick maps yearIndex = floor(daysElapsed / 365)), so the absolute
    // day advances and never resets when the year rolls over.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const dayBefore = before.context?.session.day ?? 0;
      await advanceSession(page.request, sessionId, 'day');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.session.day ?? 0,
        'the absolute day advances, never resets',
      ).toBeGreaterThan(dayBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the HUD shows the absolute day and a year number only; no crop-year day is shown beside it and the carry-over day basis is not published per countdown',
    );
    await expect(page.getByText(/crop year \d+, day \d+/)).toBeVisible();
  });

  test('The pause preview shows TTL remaining, the cap and the auto-cancel day before commitment, and the boundary receipt repeats them after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Capacity', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: pausing is only an engine action - no preview shows TTL remaining, the cap or the auto-cancel day, and no boundary receipt repeats them',
    );
    await expect(page.getByText(/auto-cancel on day/)).toBeVisible();
  });

  test('An exceeded cap shows both values, and an unavailable age says "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByRole('heading', { name: 'Year-boundary carry-over' }),
    ).toBeVisible();
    await expect(office.getByText(/Day basis:/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no cap-excess row and an unpublished basis reads "not published", never the word "unavailable"',
    );
    await expect(office.getByText(/age unavailable/)).toBeVisible();
  });

  test('A test names the carryover rule: a paused TTL, a hold and a capped bump are unchanged across day 365.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Phase lock', { exact: true }).first()).toBeVisible();
    // Results (stage 8): TTL, machine hold, overdue days and resume windows all
    // derive from absoluteRunDay; no reset was found in the live paths (Y-01 is
    // the legacy fallback only), so the rule is engine-true but not probed in
    // the UI.
    test.fail(
      true,
      'gap: no labelled probe names the carryover rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/unchanged across day 365/)).toBeVisible();
  });
});
