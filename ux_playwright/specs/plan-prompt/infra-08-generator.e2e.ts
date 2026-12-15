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
    test.fail(
      true,
      'gap: the generator/transfer-switch explanatory copy only renders when a power seam exists, and the auto-transfer automation asset is never named - the glossary is the only place the two are defined',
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
    test.fail(
      true,
      'gap: the refuel form has no reserve-after or nights-added line, and no load-shedding control exists to compare',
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
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused refuel posts no cash',
      ).toBe(cashBefore);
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
      'gap: no outage-end receipt exists in the desk or journal, so the resumed automation is never listed',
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
