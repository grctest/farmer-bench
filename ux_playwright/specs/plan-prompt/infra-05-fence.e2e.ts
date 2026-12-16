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
 * Fence - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works` card, `Livestock and
 * security` group. Fence rows show condition and due day. A failed fence pins a
 * banner: `Pasture 2 cannot be assigned - north fence failed`. The `Deadline
 * wall` carries the inspection.
 *
 * Analysis (Partially supported): the game carries two different fence models -
 * a paddock fence that refuses herd moves with `FENCE_DOWN` and can be checked
 * and repaired from the Animals desk, and a registered infrastructure fence
 * asset that raises realized theft loss but is shown as a `Gate` row with no
 * served pasture, no theft contribution and no fence card; nothing joins
 * condition, the 140-day clock, containment and theft into one readable
 * object.
 *
 * Results (prompt_results/entity-readiness/infrastructure/fence): ready -
 * technical support Fully functional, economics not established; findings
 * 0 critical, 0 high, 0 medium, 4 low (INF-01, INF-02, INF-03, INF-04).
 */
const prompt = loadPrompt('plan-prompt/infra-05-fence.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain how a failed fence affects animals and theft risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Gate access', { exact: true }).first(),
    ).toBeVisible();
    // Exposure and deterrence are published...
    await expect(office.getByText(/Theft exposure/).first()).toBeVisible();
    await expect(office.getByText(/deterrence factor/).first()).toBeVisible();
    test.fail(
      true,
      'gap: fenceUpliftPct is projected but never rendered and no screen connects a failed fence to animal containment or a theft-risk line',
    );
    await expect(office.getByText(/fence contributed/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A pasture refusal names the fence and offers a fix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the pasture board shows `Fence ok/down` per paddock but no assignment is refused with the fence named and a `Fix fence` link offered',
    );
    await expect(office.getByText(/cannot be assigned.*fence/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Repair visibly restores containment and improves exposure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Gate access', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no perimeter asset is failed in the opening and no repair transition shows containment restored or exposure improved',
    );
    await expect(
      office.getByText(/exposure improved|containment restored/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The 140-day inspection clock and condition are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    // Stage 1: the due day is fixed at 140 by kind and the status tool
    // publishes the countdown and the next enabling tool.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        {
          name: 'register_infrastructure_asset',
          args: { kind: 'fence', conditionPct: 5, dueDay: 1 },
        },
      ]);
      expect(registered.ok).toBe(true);
      const asset = registered.results[0]?.details ?? {};
      expect(asset['conditionPct']).toBe(100);
      expect(asset['dueDay'], 'a fence is inspected every 140 days').toBe(140);
      expect(asset['repairCostCents']).toBe(15_000);
      const status = await submitTurn(request, sessionId, [
        { name: 'get_infrastructure_status', args: { assetId: asset['id'] } },
      ]);
      expect(status.ok).toBe(true);
      const view = status.results[0]?.details ?? {};
      expect(view['daysUntilDue']).toBe(140);
      expect(view['enablingTool']).toBe('inspect_infrastructure_asset');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: INF-01 - the watch list shows condition and a due day but never states the 140-day inspection clock, and a fence asset is labelled `Gate` because the watch kind table maps fence to gate',
    );
    await expect(office.getByText(/140-day/i)).toBeVisible({ timeout: 2_000 });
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
      'gap: the NAV breakdown has no fence-condition line, so a once-only write-down and repair recovery are not shown',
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
      expect(result.ok, 'a repair without an asset is refused').toBe(false);
      expect(
        JSON.stringify(result),
        'the refusal names the asset it could not find',
      ).toMatch(/UNKNOWN_ID|assetId/);
      // Stage 5: a repair at full condition is refused with NO_REPAIR_NEEDED
      // before any cash moves.
      const registered = await submitTurn(request, sessionId, [
        { name: 'register_infrastructure_asset', args: { kind: 'fence' } },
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

  test('The repair sheet shows crew, materials, days, cost and the pastures reopened before confirm.', async ({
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
      'gap: no fence repair sheet exists - the direct cash repair has no crew or materials, and the paddock repair is a flat $15 with no sheet',
    );
    await expect(office.getByText(/materials/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The pasture assignment sheet shows fence status per pasture and names the fence when it refuses.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the pasture board lists rest, parasites and `Fence ok/down` but has no assignment sheet, so a refusal cannot name a fence',
    );
    await expect(office.getByText(/fence status/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The theft-exposure chip is labelled as exposure, and the theft receipt lists every deterrence factor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Theft exposure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: exposure and the deterrence factor are readouts on the desk, but no theft receipt itemises the deterrence factors - the night posts one ledger memo',
    );
    await expect(office.getByText(/theft receipt/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The breakout receipt leads with recovery steps, not blame.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Incidents', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no breakout incident or receipt exists, and nothing on the desk orders recovery steps first',
    );
    await expect(office.getByText(/recovery steps/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: a failed fence refuses the assignment and a repair makes the same pasture assignable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: INF-03/INF-04 - no fence can fail in the opening and the pasture board has no assignment action to refuse or re-enable; the pasture gate also refuses on any failed asset kind, while a failed fence blocks pasture and theft rather than field work',
    );
    await expect(office.getByText(/assignable after repair/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
