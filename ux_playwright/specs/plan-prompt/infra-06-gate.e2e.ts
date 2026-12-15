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
    test.fail(
      true,
      'gap: no gate exists on the opening farm, so no gate row shows condition, due day or the field/yard it serves - only one servesFieldId is modelled, not a list',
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
      'gap: the NAV breakdown has no gate-condition line, so a once-only write-down and recovery are not explained',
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
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused repair posts no cash',
      ).toBe(cashBefore);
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
      'gap: no gate repair sheet exists - the generic dry run lists changed sections but never condition after or the access entries restored',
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
      'gap: no gate can fail in the opening, and the blocked banner (when shown) names no field and has no reopen transition',
    );
    await expect(office.getByText(/gate reopened/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
