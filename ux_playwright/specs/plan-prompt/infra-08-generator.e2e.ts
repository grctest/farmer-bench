import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Generator - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works`, `Power` group. Generator
 * rows show condition, fuel gauge, due day and `Standby` / `Running` /
 * `Failed`. A grid-outage banner shows the loads on backup and the fuel
 * reserve. The `Power` card links here.
 *
 * Analysis (Partially supported): the `Power & backup` card is a real
 * instrument panel with grid state, cause, outage days, generator fuel and
 * capacity, installed load, reserve hours as a labelled estimate,
 * transfer-switch state, a low-reserve gauge and the paused-automation list,
 * plus `Refuel generator` and `Report outage` verbs; but it lives in the
 * Equipment office with no condition, due day or last inspected, no
 * prioritized load list or load shedding, no test run, no persistent outage
 * banner and no grid-return receipt.
 *
 * Results (prompt_results/entity-readiness/infrastructure/generator):
 * partially ready; overall Partially functional, economics Not verifiable;
 * findings 0 critical, 2 high (H-01, H-02), 3 medium (M-01, M-02, M-03),
 * 5 low (L-01, L-02, L-03, L-04, L-05).
 */
const prompt = loadPrompt('plan-prompt/infra-08-generator.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between the generator and the auto-transfer automation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Power & backup', { exact: true }).first(),
    ).toBeVisible();
    // With no generator installed the seam is honestly not published rather
    // than faked.
    await expect(office.getByText('Grid & backup', { exact: true }).first()).toBeVisible();
    await expect(
      office.getByText(/Not published - this observation carries no power seam/),
    ).toBeVisible();
    // Stage 1: registering a generator installs the power asset with a
    // 100-day due day and the published repair cost.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        {
          name: 'register_infrastructure_asset',
          args: { kind: 'generator', conditionPct: 5, dueDay: 1 },
        },
      ]);
      expect(registered.ok).toBe(true);
      const asset = registered.results[0]?.details ?? {};
      expect(asset['conditionPct']).toBe(100);
      expect(asset['dueDay'], 'a generator is inspected every 100 days').toBe(
        100,
      );
      expect(asset['repairCostCents']).toBe(15_000);
      const status = await submitTurn(request, sessionId, [
        { name: 'get_infrastructure_status', args: { assetId: asset['id'] } },
      ]);
      expect(status.ok).toBe(true);
      expect(status.results[0]?.details?.['daysUntilDue']).toBe(100);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: L-05 - the generator/transfer-switch explanatory copy only renders when a power seam exists, and the auto-transfer automation asset is never named - the glossary is the only place the two are defined; the asset-watch row also claims no affected service',
    );
    await expect(office.getByText(/auto-transfer/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The fuel gauge and the night reserve are visible during an outage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    test.fail(
      true,
      'gap: no outage or generator asset exists in the opening, and the power card shows no fuel gauge or night reserve during an outage',
    );
    await expect(office.getByText(/night reserve/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A low reserve warns before exhaustion, and exhaustion lists the systems that stopped.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    test.fail(
      true,
      'gap: the paused-automation list exists, but no low-reserve warning band (amber at two nights, red at one) and no exhaustion list of stopped systems is shown',
    );
    await expect(office.getByText(/exhaust/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Refuelling and load shedding visibly change the reserve estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'refuel');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // Stage 6: a registered generator can be refuelled; the tool reports the
    // new fuel level and the cash it charged.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const registered = await submitTurn(request, sessionId, [
        { name: 'register_infrastructure_asset', args: { kind: 'generator' } },
      ]);
      expect(registered.ok).toBe(true);
      const cashBefore = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      const refuelled = await submitTurn(request, sessionId, [
        { name: 'refuel_generator', args: { litres: 10 } },
      ]);
      expect(refuelled.ok).toBe(true);
      const details = refuelled.results[0]?.details ?? {};
      expect(details['litres']).toBe(10);
      expect(
        Number(details['generatorFuelL']),
        'ten litres are added to the tank',
      ).toBeGreaterThan(100);
      const cashAfter = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      expect((cashAfter ?? 0) - (cashBefore ?? 0)).toBe(
        -Number(details['costCents']),
      );
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the refuel form has no reserve-after or nights-added line, and no load-shedding control exists to compare; refuel_generator also has no tank-capacity bound, so the tank can be overfilled',
    );
    await expect(action.getByText(/reserve after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Grid return shows which automation resumed.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    test.fail(
      true,
      'gap: no grid-return event or resumed-automation list is shown; the card only lists paused automation',
    );
    await expect(office.getByText(/automation resumed/i)).toBeVisible({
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
        { name: 'refuel', args: {} },
      ]);
      expect(result.ok, 'a refuel without a machine is refused').toBe(false);
      // Stage 5: a repair at full condition is refused with NO_REPAIR_NEEDED
      // before any cash moves.
      const registered = await submitTurn(request, sessionId, [
        { name: 'register_infrastructure_asset', args: { kind: 'generator' } },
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
        'the refused refuel and repair post no cash',
      ).toBe(cashAfterRegister);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Refuel litres are bounded to the tank, unit-labelled, and show cost, cash after and nights added before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'refuel');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the refuel form shows tank and adding lines but no tank-capacity bound, no full-tank default, no cost, cash after or nights added before confirm',
    );
    await expect(action.getByText(/nights added/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The load list shows priority and draw against capacity, and shedding is a picker, not a typed name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Power & backup', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only paused automation is listed after the fact - no prioritized load list with draw against capacity is shown, and the engine policy is skip-all so no shedding picker can be honest',
    );
    await expect(office.getByText(/shed/i)).toBeVisible({ timeout: 2_000 });
  });

  test('`Nights at current load` is labelled an estimate; a missing fuel value is `unknown`, never `empty`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Power & backup', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the reserve appears only as a "Backup reserve" gauge marked estimate, never as "Nights at current load", and a missing fuel value has no unknown state',
    );
    await expect(office.getByText(/Nights at current load/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The outage-end receipt lists which automation resumed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    test.fail(
      true,
      'gap: H-02/L-02 - no outage-end receipt exists in the desk or journal, so the resumed automation is never listed; storm damage is also charged once per event family per run and its notice write-down excludes infrastructure-asset cents',
    );
    await expect(office.getByText(/outage (has )?ended/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: shedding one load raises the nights estimate and the total draw falls.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Power & backup', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no load-shedding control and no nights estimate are rendered, so the draw and nights cannot be compared',
    );
    await expect(office.getByText(/total draw/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
