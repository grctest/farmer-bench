import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Field entrance - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works` card, `Roads and access`
 * group, one row per entrance with `Field 7 entrance - condition 71% - inspect
 * in 12 days`. A blocked work order shows a banner: `Field 7 work blocked -
 * entrance needs repair`. The plan queue marks paused entries.
 *
 * Analysis (Partially supported): a field entrance is a registered
 * infrastructure asset with a 180-day inspection clock, a condition-derived
 * field-access derate and a repair tool, and the Water desk already renders
 * its watch row, a blocked-access banner and a repair button; but no card names
 * the field an entrance serves, inspection and resume are not offered where
 * the block appears, no Guided Farm path creates a construct job, and no
 * receipt or NAV line closes the loop.
 *
 * Results (prompt_results/entity-readiness/infrastructure/field-entrance):
 * ready - technical support Fully functional, economics not established;
 * findings 0 critical, 0 high, 0 medium, 3 low (INF-01, INF-02, INF-03).
 */
const prompt = loadPrompt('plan-prompt/infra-04-field-entrance.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what a field entrance is and why it blocks work orders.', async ({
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
      'gap: nothing on the Water desk defines a field entrance or connects it to a paused work order - the watch row is the only mention and it is generic',
    );
    await expect(office.getByText(/field entrance/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The repair preview names the work orders that will resume.', async ({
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
      'gap: the row and banner open a prefilled repair tool whose preview is the generic dry-run envelope - it never names the paused orders it will resume',
    );
    await expect(office.getByText(/will resume/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A paused work order never disappears or silently fails.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the work-order desk has no paused entrance order to keep visible; paused rows come only from carryover state and no entrance pause path exists',
    );
    await expect(
      page.getByText('Paused / overdue', { exact: true }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The entrance is inspectable on its 180-day clock with condition and due day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    await expect(office.getByText(/due day \d+/).first()).toBeVisible();
    // Stage 1: the due day is fixed at 180 by kind, the field it serves is
    // stored on the asset, and the status tool publishes the countdown.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        {
          name: 'register_infrastructure_asset',
          args: {
            kind: 'field_entrance',
            fieldId: 'F-001',
            conditionPct: 5,
            dueDay: 1,
          },
        },
      ]);
      expect(registered.ok).toBe(true);
      const asset = registered.results[0]?.details ?? {};
      expect(asset['fieldId']).toBe('F-001');
      expect(asset['conditionPct']).toBe(100);
      expect(asset['dueDay'], 'an entrance is inspected every 180 days').toBe(
        180,
      );
      const status = await submitTurn(request, sessionId, [
        { name: 'get_infrastructure_status', args: { assetId: asset['id'] } },
      ]);
      expect(status.ok).toBe(true);
      const view = status.results[0]?.details ?? {};
      expect(view['daysUntilDue']).toBe(180);
      expect(view['enablingTool']).toBe('inspect_infrastructure_asset');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: INF-01 - no field-entrance asset exists in the opening, the 180-day inspection clock is nowhere stated, and the client countdown subtracts a day-of-year from the session day so it can disagree with the year-aware engine after a rollover',
    );
    await expect(office.getByText(/180-day/i)).toBeVisible({ timeout: 2_000 });
  });

  test('NAV reflects condition once and recovers on repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('NAV breakdown', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown carries no entrance-condition line, so a once-only write-down and repair recovery are not explained',
    );
    await expect(office.getByText(/recovers? on repair/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A rejected action changes nothing.', async ({ page }) => {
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
      // Stage 5: a repair at full condition is refused with NO_REPAIR_NEEDED
      // before any cash moves.
      const registered = await submitTurn(request, sessionId, [
        { name: 'register_infrastructure_asset', args: { kind: 'field_entrance' } },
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
        'the refused repairs post no cash',
      ).toBe(cashAfterRegister);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The repair sheet names the work orders that will resume and shows machine, crew, days and cost before confirm.', async ({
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
      'gap: no entrance repair sheet exists, so the resuming orders, machine, crew, days and cost are never shown together before a confirm',
    );
    await expect(office.getByText(/crew/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A paused work order is labelled `paused` with `Why paused`, never silently dropped.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the work-order desk explains queue priority with "Why this order?" but has no paused entry with a `Why paused` line',
    );
    await expect(
      page.getByText('Why paused', { exact: true }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A disabled `Resume work` shows its reason and links to the repair path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no `Resume work` control - the paused rail is read-only and links nowhere',
    );
    await expect(
      page.getByRole('button', { name: /Resume work/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The days-saved line is labelled an estimate; the receipt shows the actual paused days.', async ({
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
      'gap: no repair receipt exists, so neither an estimated days-saved line nor the actual paused days are shown',
    );
    await expect(office.getByText(/days saved/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: repairing an entrance resumes exactly the listed orders.', async ({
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
      'gap: no entrance is failed and no listed order exists to resume, so the exact resume set cannot be observed',
    );
    await expect(office.getByText(/orders resumed/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
