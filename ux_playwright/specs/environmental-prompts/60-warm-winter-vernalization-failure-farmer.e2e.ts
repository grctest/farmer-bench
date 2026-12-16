import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Warm-winter-vernalization-failure farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Winter crop card on the Crop desk, the
 * chilling bank meter, the locked-stage badge, the warm-winter alert, the
 * recovery dialog and the harvest preview.
 *
 * Analysis (Not supported): Not supported - the engine fully models chilling
 * accrual, the 600-hour requirement, the jointing/heading gate and the
 * late-planting haircut, and the public observation even publishes a
 * vernalization fraction, but the dashboard shows none of it: a stalled winter
 * stand looks like an ordinary green crop with no bank, no lock reason, no
 * warm-winter alert and no recovery choice.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer):
 * stages 1-5 audited; findings 0 critical, 1 high, 9 medium, 2 low - cold is a
 * real gate (Night credits 24 h below 7 C, 3.6 h on warm nights, 600 h
 * required, GDD scaled and stage pinned), but a 365-day run cannot finish the
 * winter-crop loop (V1), the haircut is planting-date-only (V2) and zoned
 * stands chill on air temperature while whole fields use soil (V4).
 */
const prompt = loadPrompt('environmental-prompts/60-warm-winter-vernalization-failure-farmer.md');

/** Read the field status rows through the API (read-only, phase *). */
async function fieldStatus(
  page: Page,
): Promise<readonly Record<string, unknown>[]> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'get_field_status', args: {} },
    ]);
    expect(result.ok, `get_field_status answers: ${result.code}`).toBe(true);
    const details = (result.results[0]?.details ?? {}) as Record<string, unknown>;
    return (details['fields'] ?? []) as readonly Record<string, unknown>[];
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The winter card shows accrued chilling hours, the crop requirement and the satisfied flag before planting is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Crop desk is real, but it prints only a bare stage word.
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    // Engine authority (stage 1): field status publishes the soil temperature
    // that drives chilling, and for vernalizing stands the hours, requirement,
    // shortfall, progress and satisfied flag.
    const rows = await fieldStatus(page);
    expect(rows.length, 'the farm has fields').toBeGreaterThan(0);
    expect(
      typeof rows[0]?.['soilTempC'],
      'the chilling input (soil temperature) is published',
    ).toBe('number');
    test.fail(
      true,
      'gap: there is no winter crop card - vernalizationFraction is published by the public observation but the Crop desk reads only stage, so no chilling hours, requirement or satisfied flag appear (observe-views.ts:3380; crop-desk.tsx:105-113); the readout is also published for non-vernalizing crops (V6)',
    );
    await expect(office.getByText(/chilling hours/i).first()).toBeVisible();
    await expect(office.getByText(/satisfied/i).first()).toBeVisible();
  });

  test('Warm days are visibly skipped and explained as not counting toward chilling.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no chilling bank readout - the 7 °C cold band and the 15% warm-night share are never shown, so warm days cannot be struck through as skipped (chill-photoperiod.ts:13-20); the warm-night share means a warm winter still accrues 3.6 h a night and can eventually satisfy 600 h (L2)',
    );
    await expect(office.getByText(/too warm to count/i)).toBeVisible();
    await expect(office.getByText(/only nights below 7 °C/i)).toBeVisible();
  });

  test('A locked jointing or heading stage names the chilling gate and the hours remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk prints the bare stage word - the engine pins the stand at vegetative but the UI gives no gate, no remaining hours and no recovery prompt (phenology.ts:587-620); the GDD and stage paths use different vernalization fallbacks (V3)',
    );
    await expect(office.getByText(/Jointing locked/i)).toBeVisible();
    await expect(office.getByText(/\d+ more chilling hours/i)).toBeVisible();
  });

  test('The chilling projection is shown as an estimate with a range, or as unavailable when the forecast does not cover it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no chilling projection with a range or an honest unavailable state - the weather strip publishes tMax/tMin only, with no normal comparison or projection; the chilling band, rate and hours-per-night are not exposed either (V7)',
    );
    await expect(office.getByText(/chilling projection/i)).toBeVisible();
    await expect(office.getByText(/\d+-\d+ h|unavailable/i).first()).toBeVisible();
  });

  test('The winter-survival haircut appears in the harvest preview and the final result.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the planting-window winter-survival haircut settles silently through the late-planting tiers and the harvest readiness panel never attributes a lower potential to it (timing-curves.ts:326-390; crop-desk.tsx:2054-2140); the haircut is planting-date-only, not weather-driven (V2)',
    );
    await expect(
      office.getByText(/winter[- ]survival haircut/i),
    ).toBeVisible();
  });

  test('No raw field or crop id appears; the field and seed are pickers with cost and window beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no recovery form exists with field and seed pickers showing cost and window - Replant is a generic Plant form prefilled with field_id (field-stand-card.tsx:595-610)',
    );
    await expect(
      office.getByRole('combobox', { name: /seed/i }),
    ).toBeVisible();
    await expect(office.getByText(/window/i).first()).toBeVisible();
  });

  test('The recovery review shows the seed cost, days left and the expected outcome as a range before the commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no recovery review - no seed cost, no days left in the spring window and no expected-outcome range; after a fall planting no spring window is left in a 365-day run (V1)',
    );
    await expect(
      office.getByText(/days left in the spring window/i),
    ).toBeVisible();
    await expect(
      office.getByText(/expected outcome.*range|range.*expected outcome/i),
    ).toBeVisible();
  });

  test('A locked stage names the chilling gate and the hours remaining, and warm skipped days are struck through with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no locked stage and no skipped warm-day markers exist on the winter card',
    );
    await expect(
      office.getByText(/\d+ of \d+ chilling hours/i),
    ).toBeVisible();
    await expect(office.getByText(/too warm to count/i)).toBeVisible();
  });

  test('The harvest preview shows the winter-survival haircut as its own line, and the projection shows a range or an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither a haircut line nor a ranged projection exists in the harvest preview',
    );
    await expect(
      office.getByText(/winter[- ]survival haircut/i),
    ).toBeVisible();
    await expect(
      office.getByText(/\d+-\d+ h|projection unavailable/i),
    ).toBeVisible();
  });

  test('A test names the warm-day skip and asserts the chilling count does not rise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the chilling count is not rendered at all, so a warm-day skip cannot be observed leaving it unchanged',
    );
    await expect(office.getByText(/skipped.*too warm/i)).toBeVisible();
    await expect(office.getByText(/chilling unchanged/i)).toBeVisible();
  });
});
