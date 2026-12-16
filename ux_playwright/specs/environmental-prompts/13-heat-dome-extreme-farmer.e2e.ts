import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Heat-dome-extreme farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip "Extreme heat" card with
 * the dome outlook, the arming tracker during a hot streak, the impact report
 * after the event, and the planting preview's heat shading.
 *
 * Analysis (Partially supported): Partially supported. The Weather strip
 * reports whether the dome is armed, the hot-day streak and the trigger
 * temperature, and the season recap and Disaster desk echo it, but there is no
 * outlook with odds or a magnitude band, no day-by-day arming tracker, no
 * attributed impact report and no preparation dialog.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/heat-dome-extreme-farmer):
 * overall Partial; 7 stages (read surface partially functional, arming rate is not
 * the realized rate, triggers are marginal and can duplicate, impact is flowering
 * only at a fixed loss, compounding is undercut, settlement is partial, profit is
 * cosmetic-to-weak); findings 5 high, 5 medium, 5 low.
 */
const prompt = loadPrompt('environmental-prompts/13-heat-dome-extreme-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The dome outlook shows the trigger band, the return interval and the magnitude band as a probability range labeled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    // The arming chip, or the honest "not published" line beside it.
    await expect(strip).toContainText(/heat dome|heat-dome arming/);
    // Engine authority: the observation publishes the live trigger and count.
    const { sessionId } = await createSession(page.request);
    try {
      const context = (await turnContext(page.request, sessionId)) as unknown as {
        weather?: {
          heatDome?: { triggerTempC?: number; requiredHotDays?: number };
          today?: {
            heatDome?: { triggerTempC?: number; requiredHotDays?: number };
          };
        };
      };
      const dome = context.weather?.heatDome ?? context.weather?.today?.heatDome;
      expect(dome, 'the observation publishes the heat-dome block').toBeDefined();
      expect(dome?.triggerTempC, 'the live trigger temperature').toBe(32);
      expect(dome?.requiredHotDays, 'HEAT_DOME_REQUIRED_HOT_DAYS').toBe(5);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the strip shows one trigger temperature and the arming state - no trigger band, no return interval, no magnitude band and no probability range labelled an estimate; the 1-in-6 figure is an arming rate, not the realized dome rate, which is unpublished (HD-04), the declared 35 C trigger is hidden by default (HD-09), and severity bands never scale the applied loss (HD-03)',
    );
    await expect(strip).toContainText(/about 1 in \d/);
    await expect(strip).toContainText(/mild to severe/i);
  });

  test('The arming tracker shows consecutive hot days toward the trigger every day of a hot streak.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toContainText(/heat dome|heat-dome arming/);
    test.fail(
      true,
      'gap: the arming state is one sentence with a hot-streak count - there are no day chips, no days remaining beside the forecast, and no per-day tracker; consecutive qualifying nights stack duplicate dome records (HD-02), there is no watch/warning stage and the multi-day window is not in the briefing (HD-10), and the streak cannot cross the year boundary (HD-11)',
    );
    await expect(strip).toContainText(/\d+ of \d+ hot days/);
  });

  test('The impact report names each affected entity and attributes its loss to the settled band.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no impact report - no affected field, herd or crew is listed with a loss attributed to the settled band; the dome uplift is published but never applied to weather (HD-01), the severity band never scales the flowering-only loss (HD-03), and the livestock/apiary bands have no consumer (HD-06)',
    );
    await expect(page.getByText(/impact report/i)).toBeVisible();
  });

  test("A season without a dome is reported honestly, with the preparation's residual value.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toContainText(/heat dome|heat-dome arming/);
    test.fail(
      true,
      "gap: no no-dome outcome is reported, and preparation's residual readiness value is never shown; the profit lens is a synthetic crop-yield proxy that never arms a dome (HD-14)",
    );
    await expect(page.getByText(/residual readiness/i)).toBeVisible();
  });

  test('Compound events name every contributing hazard rather than crediting the dome alone.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the compound factor is a bare multiplier on the event card - the contributing hazards are never named; the compound notice id is phase-less and can trip the notice-uniqueness invariant (HD-05), compoundLossFactor is first-match rather than maximum (HD-12), and zoned stands receive no compound factor at all',
    );
    await expect(page.getByText(/contributing hazard/i)).toBeVisible();
  });

  test('Preparing for the dome ends in an in-dialog receipt with the fields prepared, the cost posted and readiness before -> after, and "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no preparation dialog and no in-dialog receipt with fields, cost and readiness before -> after; no preparation state exists, so the no-fire residual has nothing to report',
    );
    await expect(
      page.getByRole('button', { name: 'Do another' }),
    ).toBeVisible();
    await expect(page.getByText(/readiness \d+% -> \d+%/i)).toBeVisible();
  });

  test('The preparation dialog uses field and stock pickers with readable labels, no raw id typed, and bounded unit-labelled steppers defaulted to current need.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no preparation dialog exists, so there are no field or stock pickers and no bounded unit-labelled steppers defaulted to current need',
    );
    await expect(page.getByText(/Shade cloth · \d+ rolls/i)).toBeVisible();
    await expect(page.getByText(/South creek tank/)).toBeVisible();
  });

  test('A preparation option that cannot be used is disabled with its reason written out, never silently missing.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no preparation options are rendered, so an unusable one cannot be shown disabled with a written reason',
    );
    await expect(page.getByText(/shade already deployed/i)).toBeVisible();
    await expect(page.getByText(/no water source connected/i)).toBeVisible();
  });

  test('The outlook\'s probability is a range labelled an estimate everywhere it appears, and missing values read "not published", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toContainText(/heat dome|heat-dome arming/);
    test.fail(
      true,
      'gap: the outlook has no probability range, and a missing heat-dome value is omitted from the chip rather than reading "not published" beside it; the realized rate is below and not the published 1-in-6 (HD-04), the armed flag uses a different extreme-pack fallback from the engine (HD-08), and the outlook echoes fields from expired event records (HD-13)',
    );
    await expect(strip).toContainText(/probability not published/i);
  });

  test('The heat card at 360 px has no horizontal overflow, the dialog is axe serious/critical clean, and Escape returns focus to the card.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no heat card and no preparation dialog - nothing to axe-check, and no Escape path back to the card; the dome chip lives inside the Run details popover instead of on the Crop desk',
    );
    await noOverflow360(page);
    await axeClean(page);
    const dialog = page.getByRole('dialog', { name: 'Prepare for extreme heat' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('region', { name: /Extreme heat/ }),
    ).toBeFocused();
  });

  test("A test names the behaviour: no dome this season still shows the preparation's residual readiness on the receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: preparation and its receipt do not exist, so residual readiness after a no-dome season cannot be shown; no dome-versus-baseline profit delta is measured (HD-14)',
    );
    await expect(page.getByText(/preparation was not wasted/i)).toBeVisible();
  });
});
