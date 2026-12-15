import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Multi-year continuity farmer (2-3 year horizon) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Season desk's New Year review, the Farm
 * board (fields, stored grain, orchard blocks), the Contracts panel (lease,
 * certification, FSA), the Finance desk (upkeep debt, term loans, property
 * tax) and the Stewardship report.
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
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: the first year boundary is 365 days away and nothing on the History desk shows a boundary commit with its phases or day numbering, so an off-by-one at day 365 cannot be observed',
    );
    await expect(office.getByText(/day 365|day 366/).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: no New Year review exists with per-item tags (persisted, expired, cancelled, aged) and a day; the History desk only shows run history and committed snapshots',
    );
    await expect(
      office.getByText(/persisted.*expired|expired.*persisted/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A resume after carry-over re-checks the fresh state before it applies.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: no carry-over view and no resume check exists, so the fresh-state re-check before applying cannot be seen',
    );
    await expect(office.getByText(/resume check/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Stored quality, perennial stage, certification days, lease notice and upkeep debt are shown before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: no continuity ledger shows before/after values for stored quality, perennial stage, certification days, lease notice or upkeep debt across a boundary',
    );
    await expect(
      office.getByRole('heading', { name: /Continuity ledger/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A broken snapshot chain or mismatched comparison shows an honest unavailable state, not a fabricated number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const snapshots = office.getByRole('region', { name: 'Committed snapshots' });
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    await expect(snapshots).toBeVisible();
    test.fail(
      true,
      'gap: the History desk lists committed snapshots and rollback seams but has no chain-validity verdict for a broken chain and no year comparison that refuses a mismatched pair',
    );
    await expect(office.getByText(/chain (is )?broken|not comparable/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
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
    await expect(office.getByText(/by summary and desk/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
    await expect(office.getByText(/sell all/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: no renewal, sale or service action shows the cost now against the cost if deferred past the boundary, and no receipt repeats it',
    );
    await expect(office.getByText(/cost now.*cost after|deferred past/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: there is no year-boundary review with tagged rows and no year comparison that can refuse a mismatched pair',
    );
    await expect(office.getByText(/not comparable/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
    await expect(office).toBeHidden({ timeout: 1_000 });
  });
});
