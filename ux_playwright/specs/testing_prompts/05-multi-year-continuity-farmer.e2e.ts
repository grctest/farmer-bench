import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Multi-year continuity farmer (2-3 year horizon) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Season desk's New Year review, the Farm
 * board (fields, stored grain, orchard blocks), the Contracts panel (lease,
 * certification, FSA), the Finance desk (upkeep debt, term loans, property tax)
 * and the Stewardship report.
 *
 * Analysis (Partially supported): the clock rolls from day 365 to the next year
 * with no off-by-one, and carry-over work orders, stored-lot quality, perennial
 * stages, certifications and leases are each readable on their own desk, but
 * there is no New Year review, no continuity ledger, no stewardship report and
 * no year-on-year comparison.
 *
 * Results (prompt_results/testing-readiness/multi-year-continuity-farmer):
 * partially functional; the year coordinate, carry-over ageing, stored
 * quality, perennials, certification ordinals, lease renewal and snapshot
 * commits are year-index aware, but MYF-01 repeats weather every crop year and
 * MYF-02 restarts the time-weighted upkeep clock at day 1 (2 medium, 7 low,
 * 2 info).
 */
const prompt = loadPrompt('testing_prompts/05-multi-year-continuity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The year boundary commits every phase with no skipped day and no off-by-one at day 365.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk says honestly that no boundary has happened yet.
    await expect(office.getByText(/No carryover is reported yet/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the first boundary is 365 days away and no New Year review exists, so an off-by-one at day 365 cannot be observed from the dashboard even though the clock rolls correctly; Results verification confirms absoluteRunDay is zero-based and monotonic and the clock rolls yearIndex exactly once at day 365 Night',
    );
    await expect(office.getByText(/day 365|day 366/i).first()).toBeVisible();
  });

  test('Every carried item appears in the review as persisted, expired, cancelled or aged, with its day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: no New Year review exists with per-item tags (persisted, expired, cancelled, aged) and a day; the History desk only shows run history and committed snapshots; Results MYF-01 (Medium) also repeats the weather sequence every crop year, so "aged" rows would replay year 0',
    );
    await expect(office.getByText(/persisted.*expired|expired.*persisted/i).first()).toBeVisible();
  });

  test('A resume after carry-over re-checks the fresh state before it applies.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: the carry-over card lists paused/overdue orders but has no resume check that shows pass or the failing fresh-state condition before it applies; Results verification confirms the engine caps carry-over at 5/21/21/7 and autoResumeDecision re-validates window, plow, pause, gates, work window and availability in order',
    );
    await expect(office.getByText(/resume check/i).first()).toBeVisible();
  });

  test('Stored quality, perennial stage, certification days, lease notice and upkeep debt are shown before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const farmOffice = page.getByRole('dialog', { name: 'Farm office' });
    await expect(farmOffice.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no continuity ledger pairs before/after values for stored quality, perennial stage, certification days, lease notice or upkeep debt - the carry-over projection fills orders only and lifecycleAges is never populated; Results MYF-02 (Medium) shows the time-weighted upkeep clock restarts at day 1, and MYF-05..MYF-08 add single-year assumptions',
    );
    await expect(
      farmOffice.getByRole('heading', { name: /Continuity ledger/i }),
    ).toBeVisible();
  });

  test('A broken snapshot chain or mismatched comparison shows an honest unavailable state, not a fabricated number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    await expect(office.getByRole('region', { name: 'Committed snapshots' })).toBeVisible();
    test.fail(
      true,
      'gap: the History desk lists committed snapshots and rollback seams but has no chain-validity verdict for a broken chain and no year comparison that refuses a mismatched pair; Results verification confirms snapshots stay content-hashed and archive roots are order-independent, while the comparison surface is absent',
    );
    await expect(office.getByText(/chain (is )?broken|not comparable/i).first()).toBeVisible();
  });

  test('No order id, lot id or tool name appears on the review, ledger or report; carried items are picked by summary and desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: the History transcript is filtered by raw tool name and rows print raw ids in monospace; no carried-item picker by summary and desk exists',
    );
    await expect(office.getByText(/by summary and desk/i).first()).toBeVisible();
  });

  test('Every quantity is bounded by its lot or machine, unit-labelled, and defaulted where safe ("sell all" is offered, not assumed).', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stored-grain sale is a generic action form with no lot-capped quantity, unit label or "sell all" default offered beside it',
    );
    await expect(office.getByText(/sell all/i).first()).toBeVisible();
  });

  test('The cost now versus the cost after the boundary is on the action before it is pressed, and the receipt repeats it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no renewal, sale or service action shows the cost now against the cost if deferred past the boundary, and no receipt repeats it; Results MYF-02 shows a deferred item\'s time-weighted accrual silently stops across the boundary',
    );
    await expect(office.getByText(/cost now.*cost after|deferred past/i).first()).toBeVisible();
  });

  test("The review's tags are icon + word + colour, and the year comparison refuses a mismatched pair with the reason in text.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no year-boundary review with tagged rows and no year comparison that can refuse a mismatched pair - the Compare screen takes two runs, not two years; Results MYF-06 (Low) also keeps a single-365-day horizon assumption in the certification gate',
    );
    await expect(office.getByText(/not comparable/i).first()).toBeVisible();
  });

  test('At 360 px the timeline and ledger have no horizontal overflow and axe is clean with a renewal dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and no renewal dialog exists to open for the 360 px and axe check',
    );
    await expect(office).toBeHidden();
  });
});
