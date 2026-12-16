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
 * Pump - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works`, `Water` group. Pump rows
 * show condition, due day and `Irrigation` / `Stock water` chips. A blocked
 * irrigation order shows a banner naming the pump. `Water` status appears on
 * the field card and the herd card.
 *
 * Analysis (Partially supported): the engine already blocks irrigation and
 * stock water through one paired pump/well gate, emits a once-per-day
 * post-dispatch notice, and the Water desk shows per-field water service, a
 * pump watch row with repair and the pass wizard's engine refusal; but there is
 * no pump card with pressure and power state, no stock-water card, no banner
 * that names the pump, and the 110-day clock is never taught.
 *
 * Results (prompt_results/entity-readiness/infrastructure/pump): partially
 * ready; overall Partially functional, economics Not verifiable; findings
 * 0 critical, 3 high (H-01, H-02, H-03), 3 medium (M-01, M-02, M-03), 4 low
 * (L-01, L-02, L-03, L-04).
 */
const prompt = loadPrompt('plan-prompt/infra-07-pump.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what a pump failure stops.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the water service card reports source flow and status but never says what a failed pump stops (irrigation passes, stock water) - there is no stock-water card and no served-field list',
    );
    await expect(
      office.getByText(/stops.*irrigation|irrigation.*stops/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A blocked irrigation order names the pump and offers a fix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the blocked-order banner keeps only field_access rows, so a pump block (an irrigation affect) never appears there; no pump is failed and the card offers no repair link',
    );
    await expect(office.getByText(/blocked.*pump|pump.*blocked/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Repair restores irrigation and stock water visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pump is failed in the opening, and no before/after line shows irrigation and stock water restored after a repair',
    );
    await expect(office.getByText(/stock water restored/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A post-dispatch failure is reported rather than silently delivering no water.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: H-03 - PUMP_DEPENDENT_ORDER_BLOCKED is emitted at most once per field per day, but the notice is notice-only: the bound order still delivers water at completion, and nothing in the desk distinguishes a paused order from a delivered one',
    );
    await expect(
      office.getByText(/could not deliver|no water delivered/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The 110-day inspection clock and condition are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    // Stage 1: the pump registers with a 110-day due day and the status tool
    // publishes the countdown and the next enabling tool.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        {
          name: 'register_infrastructure_asset',
          args: { kind: 'pump', conditionPct: 5, dueDay: 1 },
        },
      ]);
      expect(registered.ok).toBe(true);
      const asset = registered.results[0]?.details ?? {};
      expect(asset['conditionPct']).toBe(100);
      expect(asset['dueDay'], 'a pump is inspected every 110 days').toBe(110);
      expect(asset['repairCostCents']).toBe(15_000);
      const status = await submitTurn(request, sessionId, [
        { name: 'get_infrastructure_status', args: { assetId: asset['id'] } },
      ]);
      expect(status.ok).toBe(true);
      const view = status.results[0]?.details ?? {};
      expect(view['daysUntilDue']).toBe(110);
      expect(view['enablingTool']).toBe('inspect_infrastructure_asset');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: H-01 - no pump asset exists in the opening, the 110-day inspection clock is never stated, and the client countdown ignores the year index the engine honours; the overdue clock also adds a full year after any prior-year inspection',
    );
    await expect(office.getByText(/110-day/i)).toBeVisible({ timeout: 2_000 });
  });

  test('A rejected action changes nothing.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'irrigate_field', args: {} },
      ]);
      expect(
        result.ok,
        'an irrigation without a field is refused',
      ).toBe(false);
      // Stage 5: a repair at full condition is refused with NO_REPAIR_NEEDED
      // before any cash moves.
      const registered = await submitTurn(request, sessionId, [
        { name: 'register_infrastructure_asset', args: { kind: 'pump' } },
      ]);
      expect(registered.ok).toBe(true);
      const assetId = registered.results[0]?.details?.['id'];
      const cashAfterRegister =
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      expect(
        cashAfterRegister,
        'registration posts its published 100,000c cost once',
      ).toBe(cashBefore - 100_000);
      const noNeed = await submitTurn(request, sessionId, [
        { name: 'repair_infrastructure_asset', args: { assetId } },
      ]);
      expect(noNeed.ok).toBe(false);
      expect(noNeed.results[0]?.details?.['code']).toBe('NO_REPAIR_NEEDED');
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused irrigation and repair post no cash',
      ).toBe(cashAfterRegister);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The repair sheet shows cost, days, condition after and the orders it will unblock before confirm.', async ({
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
      'gap: M-03 - no pump repair sheet exists - the prefilled repair tool shows the generic envelope, so cost, days, condition after and the orders it unblocks are never shown before confirm; a completed construct order also does not restore the asset without a second tool call',
    );
    await expect(office.getByText(/orders? (it will )?unblock/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The blocked-order banner names the pump and the field and offers `Repair pump`, `Cancel order` and `Queue`.', async ({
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
      'gap: no pump-blocked banner exists, and the generic blocked banner offers neither the field name nor `Cancel order` or `Queue`',
    );
    await expect(
      office.getByRole('button', { name: /^Cancel order$/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Pressure is a word and a number, with `unknown` distinct from `off`; a missing value is never shown as `off`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the water service card publishes flow in L/h but no pressure word or number at all, so unknown and off cannot be distinguished',
    );
    await expect(office.getByText(/pressure/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A post-dispatch blocked notice is emitted once and pauses the order instead of skipping the day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: H-03 - no post-dispatch blocked notice and no paused order are produced in the desk: the notice mutates nothing and the bound irrigation order still delivers water, so the once-only notice and the pause cannot be observed',
    );
    await expect(office.getByText(/order paused/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: a failed pump pauses an active irrigation order and the repair resumes it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: M-02 - no failed pump or active irrigation order exists in the opening, and no repair-to-resume transition is reported; the general field service derate the pump writes has no reader',
    );
    await expect(office.getByText(/irrigation order resumed/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
