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
      'gap: PUMP_DEPENDENT_ORDER_BLOCKED is emitted at most once per field per day, but the notice is a generic journal line with counts and a tool name - nothing in the desk distinguishes a paused order from a delivered one',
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
    test.fail(
      true,
      'gap: no pump asset exists in the opening, the 110-day inspection clock is never stated, and the client countdown ignores the year index the engine honours',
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
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused irrigation posts no cash',
      ).toBe(cashBefore);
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
      'gap: no pump repair sheet exists - the prefilled repair tool shows the generic envelope, so cost, days, condition after and the orders it unblocks are never shown before confirm',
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
      'gap: no post-dispatch blocked notice and no paused order are produced in the desk, so the once-only notice and the pause cannot be observed',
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
      'gap: no failed pump or active irrigation order exists in the opening, and no repair-to-resume transition is reported',
    );
    await expect(office.getByText(/irrigation order resumed/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
