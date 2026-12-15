import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Ditch - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Buildings & works` card on the farm board
 * with a `Drainage` group. The ditch row shows a condition meter and `Inspect
 * in N days` or `Overdue`. When it fails, a pinned banner says which field is
 * blocked. Inspection reminders arrive in the `Inbox` and on the `Deadline
 * wall`.
 *
 * Analysis (Partially supported): the engine owns a real 90-day inspection
 * clock, condition-derived drainage and field-access service, seeded Night
 * failure, capped storm damage, persisted runoff stamps and NAV pricing, and
 * the Water & Energy desk shows ditch condition, due day and a blocked-field
 * banner, but the card has no inspect or repair verb, no overdue or
 * last-inspected detail, no per-field service percentage, no storm receipt and
 * no AI watchlist.
 */
const prompt = loadPrompt('plan-prompt/infra-01-ditch.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the 90-day inspection rhythm and why overdue is risky.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The watch row publishes the due day and a word countdown.
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText(/due day \d+/).first()).toBeVisible();
    await expect(
      office.getByText(/in \d+ days|days past due/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the countdown is shown but nothing explains the 90-day inspection rhythm or the higher Night-failure risk once a ditch is overdue - overdue days exist only in the status tool',
    );
    await expect(office.getByText(/90-day inspection/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Condition, due day and failed state are visible without opening a report.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    await expect(office.getByText(/due day \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: condition and due day are on the row, but the failed state is never shown for the opening assets and a failed asset only surfaces as a blocked watch row - no status word or last-inspected day is projected',
    );
    await expect(
      office.getByRole('listitem').filter({ hasText: /ditch/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A failed ditch blocks the named field with a reason and a repair path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the blocked banner names the asset kind and id, never the field it blocks, and offers a single repair button with no path to work another field',
    );
    await expect(office.getByText(/Field \d+ work is blocked/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Repairing restores condition and visibly reopens the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no ditch is present to fail, and no surface states that a repaired asset reopened its field - repair is a direct cash button with no reopen line',
    );
    await expect(
      office.getByText(/field (re)?opened|reopens/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Storm damage is capped, explained and reflected once in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flood watch', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/No flood incident open/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Flood watch shows rain, open incidents and protected counts, but no damage cap, no per-asset explanation and no NAV line for storm damage',
    );
    await expect(office.getByText(/damage cap/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A rejected action never changes condition, cash or access.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'repair_infrastructure_asset', args: {} },
      ]);
      expect(
        result.ok,
        'a repair without an asset is refused',
      ).toBe(false);
      expect(
        JSON.stringify(result),
        'the refusal names the asset it could not find',
      ).toMatch(/UNKNOWN_ID|assetId/);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused repair posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The inspection and repair sheets show cost, crew hours, days and condition after before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Drainage', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no inspection or repair sheet exists for a ditch, so cost, crew hours, days and condition after are never shown before a confirm - the generic dry run lists changed sections only',
    );
    await expect(office.getByText(/crew hours/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The blocked-field banner names the ditch and the field and offers `Repair ditch`, `Inspect` and `Choose another field`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the banner would name only the asset with a single `Repair <kind>` button and a sentence of text - no field name, no `Inspect`, no `Choose another field` button',
    );
    await expect(
      office.getByRole('button', { name: /^Choose another field$/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Condition reads as a number, a word and a shape; a missing value reads `Not published`, never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: condition is a bare percentage beside a service-state badge - there is no condition word (healthy, due, overdue, failed) and no shape, and a missing condition is omitted rather than shown as Not published',
    );
    await expect(
      office.getByText(/\bhealthy\b|\boverdue\b/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Storm protection is priced per asset with the covered assets listed before the event.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flood watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Flood watch lists protected machines and structures as counts, with no per-asset protection price and no covered-asset list before a storm (`protect_flood_assets` prices sandbagging at $250 but no desk shows it)',
    );
    await expect(office.getByText(/Protect assets - \$/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: an overdue uninspected ditch can fail at night and the failure receipt names the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no ditch exists on the farm and no night-failure receipt names a field - a failure would only surface as a blocked watch row and a yearly Inbox notice',
    );
    await expect(office.getByText(/failed overnight/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
