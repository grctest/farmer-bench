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
 * Gate - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works`, `Livestock and security`
 * group. Gate rows show condition and due day. A failed gate shows a banner on
 * the affected field or yard. Security warnings link here.
 *
 * Analysis (Partially supported): the Security desk's `Gate access` card
 * already shows gate condition, due day, overdue days, last inspected, the
 * served field, lock state, an access list and the perimeter theft exposure
 * with the gate's contribution; but the card has no inspect, repair or lock
 * verb, the `locked` access state is never emitted, the failure reason
 * overclaims a pasture block the engine does not implement, there is no night
 * warning, and no receipt closes the loop.
 *
 * Results (prompt_results/entity-readiness/infrastructure/gate): partially
 * ready; overall Partially functional, economics Not verifiable; findings
 * 0 critical, 2 high (H-01, H-02), 3 medium (M-01, M-02, M-03), 4 low
 * (L-01, L-02, L-03, L-04).
 */
const prompt = loadPrompt('plan-prompt/infra-06-gate.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain how a gate affects access and theft risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Gate access', { exact: true }).first(),
    ).toBeVisible();
    // The empty card teaches the purpose...
    await expect(
      office.getByText(/Gates control who and what enters your farm/),
    ).toBeVisible();
    // ...and the perimeter exposure is published with the gate's share.
    await expect(office.getByText(/Theft exposure/).first()).toBeVisible();
    await expect(office.getByText(/gate contributed/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no gate exists on the opening farm, and the theft figure is the uncapped uplift with no warning surface saying it is before the 2x cap',
    );
    await expect(office.getByText(/theft risk/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The gate card shows condition, due day and what it serves.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Gate access', { exact: true }).first(),
    ).toBeVisible();
    // Stage 1: the gate registers at 100 condition, a 140-day due day and the
    // published 15,000c repair cost; the status tool publishes the countdown.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        {
          name: 'register_infrastructure_asset',
          args: { kind: 'gate', fieldId: 'F-001', conditionPct: 5, dueDay: 1 },
        },
      ]);
      expect(registered.ok).toBe(true);
      const asset = registered.results[0]?.details ?? {};
      expect(asset['conditionPct']).toBe(100);
      expect(asset['dueDay'], 'a gate is inspected every 140 days').toBe(140);
      expect(asset['repairCostCents']).toBe(15_000);
      expect(asset['fieldId']).toBe('F-001');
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
      'gap: M-01 - no gate exists on the opening farm, so no gate row shows condition, due day or the field/yard it serves - only one servesFieldId is modelled, not a list, and H-01 makes the overdue clock add a full year after any prior-year inspection',
    );
    await expect(office.getByText(/serves/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Repair restores access and reduces exposure visibly.', async ({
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
      'gap: there is no failed gate to repair, no verb on the card, and no before/after exposure line - repair lives on the Water watch row',
    );
    await expect(
      office.getByText(/exposure (reduced|improved)/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("Theft losses show the gate's contribution rather than a bare number.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Theft and incident log', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the incident log has no theft entry that itemises the gate contribution - the loss would be a single capped ledger figure',
    );
    await expect(office.getByText(/gate contribution/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('NAV reflects condition once and recovers.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('NAV breakdown', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: H-02/L-02/L-03 - the NAV breakdown has no gate-condition line, so a once-only write-down and recovery are not explained; storm damage is stamped by catalog event id (one charge per event family per run) and the storm notice write-down excludes infrastructure-asset cents',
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
        { name: 'register_infrastructure_asset', args: { kind: 'gate' } },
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

  test('The repair sheet shows cost, days, condition after and the access entries restored before confirm.', async ({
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
      'gap: M-03 - no gate repair sheet exists - the generic dry run lists changed sections but never condition after or the access entries restored, and a completed construct order does not restore the asset without a second tool call',
    );
    await expect(office.getByText(/condition after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every access entry carries a state word (`open`, `locked`, `blocked`) and a reason.', async ({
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
      'gap: with no gates there are no access entries, and the projection emits only open or blocked - `locked` is dead vocabulary with no lock action',
    );
    await expect(
      office.getByText(/^(open|locked|blocked)$/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A missing exposure or condition reads `Not published`, never zero or `0%`.', async ({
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
      'gap: the card prints a numeric exposure always and there is no gate condition to read - an absent value would read `unavailable`, not `Not published`, and no `security unknown` state exists',
    );
    await expect(
      office.getByText(/exposure.*Not published|condition.*Not published/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Lock and unlock each require one confirm that names the gate and the affected access.', async ({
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
      'gap: no lock tool exists - lock state is only derived from a lock security control and printed, so no confirm can name a gate and its access',
    );
    await expect(
      office.getByRole('button', { name: /^(Lock|Unlock) / }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: a failed gate blocks the named field and the repair reopens it.', async ({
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
      'gap: M-02 - no gate can fail in the opening, and the blocked banner (when shown) names no field and has no reopen transition; a failed gate does not pause field work at all (it blocks pasture and raises theft), and the general field service derate it writes has no reader',
    );
    await expect(office.getByText(/gate reopened/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
