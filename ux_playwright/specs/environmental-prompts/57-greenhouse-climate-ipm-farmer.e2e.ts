import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Greenhouse-climate-ipm farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Greenhouse card on the Crop desk, the
 * climate mode dial, the pest scouting card, the release dialog, and the
 * nightly receipt.
 *
 * Analysis (Partially supported): Partially supported - a Greenhouse houses
 * card on the Field desk already shows mode, setpoint, humidity against
 * target, disease factor, degree-hours and sticky/release counts, but the 78%
 * mould threshold, energy rate, mode preview, scouting sample language,
 * release dialog and nightly receipt are absent, and a short-cash heating
 * night is silently not heated.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer):
 * stages 1-5 audited; findings 0 critical, 1 high, 10 medium, 4 low - the Night
 * seam blends outside humidity past the 78% mould line and charges mode
 * energy (400/2,400/800c), but degree-hours never reset (G1), energy fails
 * open when cash is short (G2), base plus climate energy double-charges (G3)
 * and releases are priced on whole-field acres (G7).
 */
const prompt = loadPrompt('environmental-prompts/57-greenhouse-climate-ipm-farmer.md');

/** Call one tool through the API and return the turn result entry. */
async function call(
  page: Page,
  name: string,
  args: Record<string, unknown>,
): Promise<{ readonly ok: boolean; readonly code: string; readonly details: Record<string, unknown> }> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [{ name, args }]);
    const entry = result.results[0];
    return {
      ok: result.ok,
      code: entry?.code ?? result.code,
      details: (entry?.details ?? {}) as Record<string, unknown>,
    };
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The house card shows mode, inside humidity with the 78% threshold, controller status and tonight's energy rate.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The structure profile is the engine authority for covered acres and
    // per-night energy; the greenhouse covers one acre (stage 1/5).
    const profile = await call(page, 'get_protected_structure_status', {});
    const profiles = (profile.details['profiles'] ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    expect(profiles['greenhouse'], 'the greenhouse profile is published').toBeDefined();
    expect(
      profiles['greenhouse']?.['coveredAcres'],
      'the greenhouse covers one acre',
    ).toBe(1);
    expect(typeof profiles['greenhouse']?.['energyCentsPerNight']).toBe('number');
    test.fail(
      true,
      'gap: the Greenhouse houses card shows a mode badge, setpoint, a humidity gauge against the player target, disease factor, degree-hours and sticky/release counts - but no inside temperature, no 78% mould line, no controller fault and no energy rate (field-desk.tsx:348-437); status omits the energy rate and mould threshold (G9) and publishes three different disease numbers (G5)',
    );
    await expect(office.getByText('Greenhouse houses')).toBeVisible();
    await expect(office.getByText(/78%/)).toBeVisible();
    await expect(office.getByText(/Energy: .*\/kWh/)).toBeVisible();
    await expect(office.getByText(/controller/i).first()).toBeVisible();
  });

  test('A mode change previews its humidity and energy effect as estimates and posts a settled night receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no mode preview with humidity/energy estimates and no settled nightly receipt - the per-mode blend formula and energy factor are engine-side only (greenhouse-climate.ts:291-307,448-469); the night energy charge fails open when cash is short (G2) and the base structure energy is charged on top of the climate energy (G3)',
    );
    await expect(office.getByText(/mode preview/i)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/nightly receipt|night receipt/i)).toBeVisible();
  });

  test('Scouting shows a range labeled as a sample, and a release reduces pest pressure with its cost shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: scouting is a bare integer with no range, "sample" note or cost, and a release is a count with no species picker, stock, cost or pressure reduction (field-desk.tsx:410-412; greenhouse-climate.ts:527-609); a release is priced on whole-field acres (G7) and scouting is free when cash is short (L3)',
    );
    await expect(office.getByText(/sample, not a count/i)).toBeVisible();
    await expect(office.getByText(/\d+-\d+/).first()).toBeVisible();
    await expect(office.getByText(/pressure/i).first()).toBeVisible();
  });

  test('A short-cash heating night is reported honestly on the receipt, never silently absorbed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: chargeGreenhouseEnergy silently returns the unchanged state when cash is short, so the house does not heat and nothing says so - there is no receipt line (greenhouse-climate.ts:310-320; G2)',
    );
    await expect(office.getByText(/not heated: cash short/i)).toBeVisible();
  });

  test('Forged or invalid mode arguments are refused with a plain reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // Engine authority (stage 2): an invalid mode never succeeds. On a house
    // with no climate seam the refusal is NOT_FOUND; with a seam it is
    // VALIDATION_ERROR (mode/setpoint/target bounds).
    const refused = await call(page, 'manage_greenhouse', {
      action: 'climate',
      mode: 'sauna',
    });
    expect(refused.ok, 'an invalid mode is refused').toBe(false);
    expect(refused.code).toMatch(/NOT_FOUND|VALIDATION_ERROR/);
    test.fail(
      true,
      'gap: there is no mode-change form in the desk, so an invalid mode argument is never refused in the player surface - the engine validates it only behind the generic specialist form (greenhouse-climate.ts:167-213)',
    );
    await expect(office.getByText(/not valid for this house/i)).toBeVisible();
  });

  test('No raw tool argument appears; the mode is a labelled three-way control and the release species is a picker with a bounded count.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no three-way mode control and no release dialog with a species picker and bounded count - the only mode input is a raw field in the generic form',
    );
    await expect(office.getByRole('group', { name: /mode/i })).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: /species/i }),
    ).toBeVisible();
  });

  test('Each mode option shows its humidity, temperature and energy estimate before it is set.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: mode options carry no per-option humidity, temperature and energy estimates - only a mode badge after the fact; the engine energy is 400 vent / 2,400 heat / 800 closed cents scaled by weather (stage 1/2)',
    );
    await expect(office.getByText(/vent.*heat.*closed/i).first()).toBeVisible();
    await expect(office.getByText(/humidity.*%/i).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The night ends in a receipt with settled energy, mould hours and degree-hours, and a short-cash night says it did not heat.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no nightly receipt with settled energy, mould hours and degree-hours - the card shows only running totals (field-desk.tsx:348-437), and the degree-hour accumulator never resets so the heat-carry pressure saturates (G1)',
    );
    await expect(office.getByText(/mould hours/i)).toBeVisible();
    await expect(office.getByText(/degree-hours/i).first()).toBeVisible();
    await expect(office.getByText(/energy charged/i)).toBeVisible();
  });

  test('Every number carries a unit and the 78% threshold is a labelled line plus a number; a short-cash night is never silently absorbed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the gauge measures against the player target, not the engine 78% mould threshold, so the threshold is never drawn - and a short-cash night has no receipt line (greenhouse-climate.ts:28; G2)',
    );
    await expect(
      office.getByText(/threshold.*78%|78%.*threshold/i),
    ).toBeVisible();
  });

  test('A test names the closed-house damp night and asserts the humidity path and vent option render.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no humidity path chart and no vent option, so a closed-house damp night cannot be shown - the night really does blend outside RH and can drift past 78% (stage 3), but no path or hours-above count is published',
    );
    await expect(office.getByText(/hours above 78%/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /vent/i })).toBeVisible();
  });
});
