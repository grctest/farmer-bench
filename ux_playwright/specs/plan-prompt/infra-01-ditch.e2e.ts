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
import type { APIRequestContext } from '@playwright/test';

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
 *
 * Results (prompt_results/entity-readiness/infrastructure/ditch): ready -
 * technical support Fully functional, economics not established; findings
 * 0 critical, 0 high, 0 medium, 3 low (INF-01, INF-02, INF-03).
 */
const prompt = loadPrompt('plan-prompt/infra-01-ditch.md');

/** Register one ditch in a fresh API session, returning session and asset. */
async function registerDitch(
  request: APIRequestContext,
): Promise<{ sessionId: string; assetId: string }> {
  const { sessionId } = await createSession(request);
  const registered = await submitTurn(request, sessionId, [
    {
      name: 'register_infrastructure_asset',
      args: {
        kind: 'ditch',
        conditionPct: 5,
        dueDay: 1,
        repairCostCents: 1,
      },
    },
  ]);
  expect(
    registered.ok,
    `the ditch should register: ${registered.code}`,
  ).toBe(true);
  const details = registered.results[0]?.details ?? {};
  return { sessionId, assetId: String(details['id']) };
}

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
    // Stage 1: the due day is fixed by kind (90 for a ditch), the caller
    // cannot forge it, and the status tool publishes the countdown.
    const request = page.request;
    const { sessionId, assetId } = await registerDitch(request);
    try {
      const detail = await sessionDetail(request, sessionId);
      expect(detail.context).toBeDefined();
      const status = await submitTurn(request, sessionId, [
        {
          name: 'get_infrastructure_status',
          args: { assetId },
        },
      ]);
      expect(status.ok).toBe(true);
      const view = status.results[0]?.details ?? {};
      expect(view['dueDay'], 'a ditch is inspected every 90 days').toBe(90);
      expect(view['daysUntilDue']).toBe(90);
      expect(view['overdueDays']).toBe(0);
      expect(view['enablingTool']).toBe('inspect_infrastructure_asset');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: INF-01 - the countdown is shown but nothing explains the 90-day inspection rhythm or the higher Night-failure risk once a ditch is overdue; the overdue clock also disagrees with the day-of-year due gate after a late inspection, and overdue days exist only in the status tool',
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
    // Stage 1: registration publishes the engine-set condition, due day,
    // repair cost and the ignored caller values.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        {
          name: 'register_infrastructure_asset',
          args: {
            kind: 'ditch',
            conditionPct: 5,
            dueDay: 1,
            repairCostCents: 1,
          },
        },
      ]);
      const details = registered.results[0]?.details ?? {};
      expect(details['conditionPct']).toBe(100);
      expect(details['dueDay']).toBe(90);
      expect(details['repairCostCents']).toBe(15_000);
      expect(details['costCents']).toBe(100_000);
      expect(details['ignoredArgs']).toEqual(
        expect.arrayContaining(['conditionPct', 'dueDay', 'repairCostCents']),
      );
      expect(details['failed']).not.toBe(true);
    } finally {
      await stopSession(request, sessionId);
    }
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
      'gap: INF-03 - the blocked banner names the asset kind and id, never the field it blocks, and offers a single repair button with no path to work another field; the pasture gate is also overbroad, refusing on any failed asset kind',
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
      'gap: INF-02 - no ditch is present to fail, and no surface states that a repaired asset reopened its field; repair is a direct cash button with no reopen line, and the persisted field.infrastructureServiceFactor has no reader',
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
      'gap: Flood watch shows rain, open incidents and protected counts, but no damage cap (40% storm, 15% flood), no per-asset explanation and no NAV line for storm damage',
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
      // Stage 5: register, then a repair at full condition is refused with
      // NO_REPAIR_NEEDED before any cash moves.
      const registered = await submitTurn(request, sessionId, [
        { name: 'register_infrastructure_asset', args: { kind: 'ditch' } },
      ]);
      expect(registered.ok).toBe(true);
      const assetId = registered.results[0]?.details?.['id'];
      const cashAfterRegister =
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      expect(cashAfterRegister).toBe(cashBefore - 100_000);
      const noNeed = await submitTurn(request, sessionId, [
        { name: 'repair_infrastructure_asset', args: { assetId } },
      ]);
      expect(noNeed.ok).toBe(false);
      expect(noNeed.results[0]?.details?.['code']).toBe('NO_REPAIR_NEEDED');
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused repair posts no cash',
      ).toBe(cashAfterRegister);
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
    // Stage 7: the protection tool admits infrastructure ids and prices
    // sandbagging; the covered ids come back in the result.
    const request = page.request;
    const { sessionId, assetId } = await registerDitch(request);
    try {
      const cashBefore = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      const protectedAssets = await submitTurn(request, sessionId, [
        {
          name: 'protect_flood_assets',
          args: { assetId, payForSandbags: true },
        },
      ]);
      expect(protectedAssets.ok).toBe(true);
      const details = protectedAssets.results[0]?.details ?? {};
      expect(
        details['protectedInfrastructureAssetIds'],
        'the ditch is listed as covered before the event',
      ).toContain(assetId);
      const cost = Number(details['sandbaggingCostCents']);
      expect(cost).toBeGreaterThan(0);
      const cashAfter = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      expect((cashAfter ?? 0) - (cashBefore ?? 0)).toBe(-cost);
    } finally {
      await stopSession(request, sessionId);
    }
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
