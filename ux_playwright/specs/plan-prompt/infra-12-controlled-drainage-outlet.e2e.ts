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
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Controlled drainage outlet - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Drainage outlet` card in the field
 * drawer, an outlet badge on the field card (`Blocked 14 days`), a `Release
 * before planting` suggestion, and an Inbox reminder on the planned release
 * date.
 *
 * Analysis (Partially supported): the engine already models a per-field outlet
 * (`free` / `controlled`, blocked), computes a bounded retention (35% rising to
 * 60% over 25 days) and derates effective drainage, and the Water desk prints
 * outlet, retention, mm/day and trafficability per field; but the player has no
 * outlet card, badge, hold/release verb, preview, reminder or work-window read,
 * and the only way to change the gate is the raw `manage_water_ops` specialist
 * action.
 *
 * Results (prompt_results/entity-readiness/infra/controlled-drainage-outlet):
 * partially ready; overall Partially functional, economics Not verifiable;
 * findings 0 critical, 0 high, 1 medium (CD-M1), 2 low (CD-L1, CD-L2).
 */
const prompt = loadPrompt('plan-prompt/infra-12-controlled-drainage-outlet.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can block and release an outlet and explain what each state does to water, trafficability and work windows.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The per-field table already prints the outlet state beside traffic.
    await expect(
      office.getByRole('columnheader', { name: 'Outlet' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Traffic' }),
    ).toBeVisible();
    // Stage 2: the drainage status publishes the outlet mode, set day and the
    // age-ramped retention (0 to 60%) per field, with a bounded coefficient.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const status = await submitTurn(request, sessionId, [
        { name: 'get_drainage_status', args: {} },
      ]);
      expect(status.ok).toBe(true);
      const fields = (status.results[0]?.details?.['fields'] ??
        []) as readonly Record<string, unknown>[];
      for (const field of fields) {
        if (field['outletControl'] !== undefined) {
          expect(['free', 'controlled']).toContain(field['outletControl']);
        }
        if (field['retentionPct'] !== undefined) {
          expect(Number(field['retentionPct'])).toBeGreaterThanOrEqual(0);
          expect(Number(field['retentionPct'])).toBeLessThanOrEqual(60);
        }
        if (field['effectiveDrainageMmPerDay'] !== undefined) {
          expect(
            Number(field['effectiveDrainageMmPerDay']),
          ).toBeGreaterThanOrEqual(0);
        }
      }
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: CD-L1 - no outlet card opens the gate action and no hold/release verb is offered - the only writer is the raw manage_water_ops specialist action, so the state effect on water, trafficability and work windows cannot be explained in play; the exported setDrainageBlocked also persists nothing, only the tool wrapper writes',
    );
    await expect(office.getByText(/work window/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The outlet card shows retention, effective drainage and the next field-operation consequence before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: 'Retention' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Effective' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: CD-M1 - the per-field table has retention and effective drainage, but there is no outlet card, no preview and no next field-operation consequence before a commit; the age-ramped retention shown in status is not the retention used by the effective drainage coefficient, which is frozen at the day-0 35%',
    );
    await expect(office.getByText(/next field operation/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A blocked outlet produces a visible warning when the field becomes too wet to work.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: 'Traffic' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: trafficability is a table cell (trafficable / not trafficable) with a hover title; no warning is raised when a blocked outlet makes the field too wet to work',
    );
    await expect(
      office.getByRole('alert').filter({ hasText: /too wet/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The player can set a release reminder and act on it from the Inbox.', async ({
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
      'gap: there is no outlet to set a reminder on, the suggestion engine has no drainage rule, and no Inbox item offers a release action',
    );
    await expect(office.getByText(/release reminder/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rejections are specific and non-destructive; nothing changes on a failed action.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'repair_tile', args: {} },
      ]);
      expect(result.ok, 'a tile repair without a field is refused').toBe(false);
      const outlet = await submitTurn(request, sessionId, [
        {
          name: 'manage_water_ops',
          args: { action: 'outlet', fieldId: 'F-999', mode: 'controlled' },
        },
      ]);
      expect(outlet.ok, 'an outlet on an unknown field is refused').toBe(
        false,
      );
      expect(outlet.results[0]?.details?.['code']).toBe('UNKNOWN_FIELD');
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused repair and outlet post no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Every change appears in the journal and can be inspected later.', async ({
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
      'gap: no outlet change can be made, and nothing in the desk links a journal line for one - the journal keeps tool-call entries but there is no per-field outlet history',
    );
    await expect(office.getByText(/journal line/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The AI cockpit shows the model's outlet decisions and their stated reason.", async ({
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
      'gap: the Guided Farm desk has no AI cockpit timeline of outlet decisions with reasons - trace entries carry tool names and error codes, not the retention the model saw',
    );
    await expect(office.getByText(/outlet decisions/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, mode code or field id appears on the outlet surface; the field is chosen by name and the mode reads `Open` or `Blocked` in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: 'Field' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the drainage table prints the raw field id (F-001) and the specialist form asks for `free`/`controlled` by hand - there is no field picker by name and no Open/Blocked mode control',
    );
    await expect(
      office.getByRole('combobox', { name: /Field/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("Retention, effective drainage and blocked days are unit-labelled (mm, mm/day, days) and follow the player's unit setting; retention is labelled an estimate until measured.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: 'Effective' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: retention is a bare percentage with a hover title, blocked days are not shown at all, and nothing labels retention an estimate until measured',
    );
    await expect(office.getByText(/blocked \d+ days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The confirm step shows the current mode, soil water and trafficability beside the expected retention and work-window loss, and a block or release ends in a receipt with the mode before -> after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: 'Ponded' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: CD-M1 - there is no block/release confirm step and no receipt with the mode before and after - the dry-run path is the generic tool preview, and the retention the confirm would show disagrees with the coefficient actually applied',
    );
    await expect(office.getByText(/before\s*(->|→)\s*after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An unmeasured soil-moisture reading renders as `not measured`, not 0 mm, and a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: 'Ponded' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a missing ponded depth renders as "none" in the Ponded column, never as "not measured"',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the outlet card and preview have no horizontal overflow and axe reports no serious/critical violations with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: there is no outlet card or outlet preview to measure - only the Water desk shell is checked',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Drainage outlet' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
