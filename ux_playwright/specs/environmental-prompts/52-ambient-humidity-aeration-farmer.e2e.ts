import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, unitsOnNumbers } from '../../support/probes.ts';

/**
 * Ambient humidity aeration - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the grain store desk with bin cards, the
 * aeration window card, the dryer batch dialog, the settlement ticket and
 * journal alerts.
 *
 * Analysis (Partially supported): Partially supported - the storage desk's lot
 * passport shows moisture, holding temperature, RH, wet hours, mycotoxin risk
 * and silo heating, and the engine computes aeration equilibrium, prices fan
 * hours and dryer fuel, and settles moisture and damage at sale, but the
 * equilibrium comparison, the 7-day aeration window, the fan-hours control and
 * the dryer preview never reach the player.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer):
 * stages 1-7 audited; findings 0 critical, 0 high, 3 medium, 4 low - humidity,
 * equilibrium, aeration mutation and metered dryer fuel are wired, but heat
 * dockage is unreachable above the 60 C ceiling (AHA-01), aeration can wet
 * grain with no guard (AHA-02) and the paired lens is a lot-value proxy (AHA-03).
 */
const prompt = loadPrompt('environmental-prompts/52-ambient-humidity-aeration-farmer.md');

/** Today's storage air and per-lot moisture through the API (phase *). */
async function binAir(page: Page): Promise<{
  readonly airTemperatureC: unknown;
  readonly relativeHumidityPct: unknown;
  readonly lots: readonly Record<string, unknown>[];
}> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'get_bin_safety_status', args: {} },
    ]);
    expect(result.ok, `get_bin_safety_status answers: ${result.code}`).toBe(
      true,
    );
    const details = (result.results[0]?.details ?? {}) as Record<string, unknown>;
    return {
      airTemperatureC: details['airTemperatureC'],
      relativeHumidityPct: details['relativeHumidityPct'],
      lots: (details['lots'] ?? []) as readonly Record<string, unknown>[],
    };
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The bin card shows moisture, target, ambient temperature and humidity, and the equilibrium estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // Engine authority (stage 1/3): ambient air and lot moisture are real;
    // equilibrium is computed but not projected into the status payload.
    const air = await binAir(page);
    expect(typeof air.airTemperatureC, 'ambient temperature is published').toBe(
      'number',
    );
    expect(
      typeof air.relativeHumidityPct,
      'ambient humidity is published',
    ).toBe('number');
    expect(air.lots.length, 'the farm holds grain lots').toBeGreaterThan(0);
    expect(
      air.lots.every((lot) => typeof lot['moisturePct'] === 'number'),
      'each lot publishes its moisture',
    ).toBe(true);
    test.fail(
      true,
      'gap: the lot passport shows moisture but no target, no ambient temperature/RH line and no equilibrium estimate - equilibrium is computed and returned by aeration yet no Astro module reads it (storage.ts:1720-1738); the air is the regional daily mean, not a bin-level night reading (AHA-06)',
    );
    await expect(office.getByText(/target moisture/i)).toBeVisible();
    await expect(office.getByText(/equilibrium/i).first()).toBeVisible();
    await expect(office.getByText(/ambient/i).first()).toBeVisible();
  });

  test('Aeration on a humid night is warned against, and the moisture effect is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no aeration window card, no humid-night warning and no moisture-direction readout (down or up) before the fan starts - aeration on a wetting night raises moisture, charges the fan and gives no warning or refusal (AHA-02)',
    );
    await expect(office.getByText(/Humid night/i)).toBeVisible();
    await expect(office.getByText(/would add moisture/i)).toBeVisible();
    await expect(office.getByText(/moisture direction/i)).toBeVisible();
  });

  test('The dryer previews fuel, final moisture and heat-damage risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the dryer is a generic manage_storage verb - there is no batch dialog previewing fuel, final moisture and heat-damage risk (action-catalog.ts:830-838; drying.ts:754-850); the heat share is always 0 because nothing can set the dryer above the 60 C ceiling (AHA-01)',
    );
    await expect(office.getByText(/heat[- ]damage/i)).toBeVisible();
    await expect(office.getByText(/final moisture/i)).toBeVisible();
    await expect(office.getByText(/fuel/i).first()).toBeVisible();
  });

  test('The settlement ticket attributes moisture and heat dockage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no grain settlement ticket separates moisture dockage from heat dockage and attributes each to the lot or batch that caused it (settlement-preview.ts:358-366); heat dockage cannot occur at all (AHA-01)',
    );
    await expect(office.getByText(/dockage/i).first()).toBeVisible();
    await expect(office.getByText(/moisture dockage/i)).toBeVisible();
    await expect(office.getByText(/heat dockage/i)).toBeVisible();
  });

  test('Forecast windows show uncertainty, and unpublished values show unavailable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no 7-day aeration window strip with an uncertainty note, and unpublished forecast values are not marked unavailable (weather-strip.tsx:161-173); humidity is a provisional daily mean with no hourly window (AHA-06)',
    );
    await expect(
      office.getByText(
        /7-day.*uncertain|uncertain.*7-day|forecast.*uncertainty note/i,
      ),
    ).toBeVisible();
    await expect(
      office.getByText(/aeration.*unavailable|unavailable.*aeration/i),
    ).toBeVisible();
  });

  test('No raw bin or lot id appears; bins and lots are pickers and the night is chosen from the rated 7-day strip.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: there is no bin/lot picker and no rated 7-day night strip; storage records are listed by raw id',
    );
    await noEngineIds(page);
    await expect(page.getByText(/7-day|7 day/i).first()).toBeVisible();
  });

  test('Fan hours are bounded and defaulted, and the cost updates before the fan starts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the manage_storage form exposes no fan-hours stepper (the engine defaults to 24 h and caps it at AERATION_MAX_AIRFLOW_HOURS_PER_CALL) and no live fan cost line (action-fields.ts:715-728)',
    );
    await expect(office.getByText(/fan hours/i)).toBeVisible();
    await expect(office.getByText(/cost per hour/i)).toBeVisible();
  });

  test('The equilibrium target and moisture direction are shown next to the current moisture before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pre-start summary pairing current moisture with the equilibrium target and the moisture direction',
    );
    await expect(office.getByText(/moisture direction/i)).toBeVisible();
    await expect(office.getByText(/equilibrium target/i)).toBeVisible();
  });

  test('The fan and dryer end in an in-card receipt reconciling the estimate with the settled values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no in-card fan or dryer receipt exists to reconcile estimated moisture with settled values and the power or fuel cost, and the dryer estimate can use a different capacity than the live batch (AHA-07)',
    );
    await expect(office.getByText(/moisture before.*after/i)).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('A test names the humid-night warning and asserts the fan start is not silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the fan cannot be started from the desk, so a humid night produces no warning before the start control - the engine charges the fan even when equilibrium is above the lot moisture (AHA-02)',
    );
    await expect(office.getByText(/air too humid/i)).toBeVisible();
    await expect(office.getByText(/next (good|dry) night/i)).toBeVisible();
    await unitsOnNumbers(page);
  });
});
