import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Roller - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Crust forming" card after planting when
 * the crust index rises, a Rolling Planner with a window indicator, and a
 * before/after emergence card.
 *
 * Analysis (Partially supported): the roller already satisfies the
 * honest-roller rule (no calibration or speed control is drawn anywhere), and
 * the engine models a five-day post-sowing window, wet-ground crust penalty and
 * a single-use establishment leg, but the dashboard shows none of it: no crust
 * card, no window indicator and no before/after emergence forecast, so the
 * player rolls blind.
 *
 * Results (prompt_results/entity-readiness/equipment/roller): partially
 * functional; the roll loop is source-verified end to end (a post-sowing
 * in-window pass raises yield potential 2.5%, a wet pass caps the surface) and
 * economics are not established; findings 2 medium (COLD-EXPOSURE-CAP,
 * USED-BASIS) and 2 low (COLD-WEAR-VALUE, ROLLER-R-02 crustingStandFactor is a
 * deprecated alias); ROLLER-R-01 and ROLL-NO-CALIBRATION are resolved.
 */
const prompt = loadPrompt('plan-prompt/equipment-21-roller.md');

/** The Equipment desk. The roller is not in the opening fleet. */
async function desk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open a tool from the office's full tool index by its player label. */
async function openTool(page: Page, label: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can roll a crusted field and see the emergence benefit without reading JSON or a tool name.', async ({
    page,
  }) => {
    await desk(page);
    await plainLanguage(page);
    const action = await openTool(page, 'Roll a field');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the roll form shows only field, machine and operator - no crust index and no emergence forecast are shown',
    );
    await expect(
      action.getByRole('region', { name: 'Rolling Planner' }),
    ).toBeVisible();
  });

  test('The window (too early / in window / too late) is visible before confirming.', async ({
    page,
  }) => {
    await desk(page);
    const action = await openTool(page, 'Roll a field');
    // The description already states the post-sowing window rule.
    await expect(action.getByText(/post-sowing window/)).toBeVisible();
    test.fail(
      true,
      'gap: the five-day window is engine-side and no UI reads it - there is no window indicator, only a sentence of description',
    );
    await expect(action.getByText(/too early|in window|too late/)).toBeVisible();
  });

  test('An out-of-window pass is honestly labeled as low-benefit.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: the out-of-window result is only an inbox notice after the pass - nothing is labelled low-benefit before confirm',
    );
    await expect(page.getByText(/little benefit/i)).toBeVisible();
  });

  test('No fake calibration control is shown for the roller.', async ({
    page,
  }) => {
    await desk(page);
    const action = await openTool(page, 'Roll a field');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    // The honest-roller rule holds today: no calibration, no speed setting.
    await expect(
      action.getByRole('region', { name: 'Calibration' }),
    ).toHaveCount(0);
    await expect(
      action.getByRole('spinbutton', { name: /speed/i }),
    ).toHaveCount(0);
    // Engine authority (stage 5): the roller has no calibration kind, so a
    // calibration request is refused with a reason and posts no cash.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'roller' } },
      ]);
      expect(
        bought.ok,
        `the roller should be orderable: ${bought.code}`,
      ).toBe(true);
      expect(bought.results[0]?.details?.['purchasePriceCents']).toBe(700_000);
      const machineId = String(bought.results[0]?.details?.['machineId']);
      const cashBeforeCalibration =
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
        0;
      const calibrated = await submitTurn(request, sessionId, [
        { name: 'calibrate_equipment', args: { machineId, kind: 'planter' } },
      ]);
      expect(
        calibrated.ok,
        'a roller has no calibration routine',
      ).toBe(false);
      expect(calibrated.code).toBe('CALIBRATION_NOT_APPLICABLE');
      expect(calibrated.results[0]?.details?.['reason']).toBe(
        'this implement has no calibration routine',
      );
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
          0,
        'the refused calibration posts no cash',
      ).toBe(cashBeforeCalibration);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Fuel, hours, condition and cash change exactly once per pass.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no roll receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled roll receipt' }),
    ).toBeVisible();
  });

  test('The rolling log records the window and the result.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: no rolling log exists - work orders are listed generically with no window status or stand outcome',
    );
    await expect(office.getByRole('region', { name: 'Rolling log' })).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-roll.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the rolling surface, and no calibration or setting control is rendered when the engine has no consumer for it.', async ({
    page,
  }) => {
    await desk(page);
    // The second half of the criterion is already met.
    await expect(
      page.getByRole('region', { name: 'Calibration' }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as utility_tractor_75 on the rolling surface today',
    );
    await noEngineIds(page);
  });

  test('The window status ("too early / in window / too late") is visible before Roll, and an out-of-window pass is labelled low-benefit on the receipt and in the log.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no window status is shown before Roll, and no receipt or log labels an out-of-window pass',
    );
    await expect(page.getByRole('region', { name: 'Roll receipt' })).toBeVisible();
    await expect(page.getByText(/low-benefit|little benefit/i)).toBeVisible();
  });

  test('An unmeasured crust index shows "not measured", not zero.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: there is no crust index at all, so its unmeasured state cannot render as "not measured"',
    );
    await expect(page.getByText(/crust not measured/i)).toBeVisible();
  });

  test('The deal (acres, hours, litres, dollars, emergence gain) is visible before Roll, and the receipt keeps the settled result.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no roll deal is previewed and no receipt keeps a settled emergence result',
    );
    await expect(page.getByRole('region', { name: 'Roll deal' })).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the honest-roller rule (no fake setting).', async ({
    page,
  }) => {
    const office = await desk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Rolling Planner does not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Rolling Planner' }),
    ).toBeVisible();
  });
});
