import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Greenhouse - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Greenhouse card on the selected field;
 * Plan-queue chores "Set climate", "Scout", "Release beneficials"; Inbox
 * pest/disease alerts; journal; suggestion "Humidity high - vent tonight".
 *
 * Analysis (Partially supported): the engine runs a real greenhouse climate
 * loop (setpoints, nightly energy, humidity-driven disease, scouting, validated
 * beneficial releases, controller faults and a bounded service cost), but the
 * dashboard offers one generic manage_greenhouse form with a flat list of
 * fallback fields and a field card that shows only mode, setpoint, humidity and
 * a disease factor; the pest list, scout report, release picker, fault, cost
 * preview and night line are all missing.
 *
 * Results (prompt_results/entity-readiness/equipment/greenhouse): partially
 * functional - 5 medium (G2-02, G2-03, G2-04, G2-05, G2-06), 1 low (G2-07),
 * 0 high; the seam, setpoint validation, nightly energy charge, disease
 * pressure, validated releases, fault/service and structure weather are live,
 * but the status disease factor omits the settlement term (G2-02) and a heater
 * fault never freezes the crop (G2-06).
 */
const prompt = loadPrompt('plan-prompt/equipment-38-greenhouse.md');

/** Open the Fields desk, where a field's greenhouse card lives. */
async function fields(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Field records')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can enable, set, scout, release and advance a night without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no greenhouse is enabled on a field, so there is no enable, set, scout, release or night-advance flow - only a generic manage_greenhouse form',
    );
    await expect(
      office.getByRole('region', { name: 'Greenhouse climate panel' }),
    ).toBeVisible();
  });

  test('Setpoints are range-checked and costed.', async ({ page }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: bounds exist (2-40 °C, 30-95% RH) but no setpoint editor shows them, and the per-night energy cost is never previewed (results stage 5: vent 400c, heat 2,400c, closed 800c per night, times the weather factor)',
    );
    await expect(
      office.getByText(/clamped to the published band/i),
    ).toBeVisible();
    await expect(office.getByText(/2-40 °C/)).toBeVisible();
  });

  test('Disease pressure responds to climate and affects yield/grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no disease-pressure meter or yield/grade consequence is shown; the greenhouse board is absent without a greenhouse observation and its disease factor has no meaning beside it (results: G2-02 Medium - the status factor omits the degree-hour term settlement applies)',
    );
    await expect(office.getByText(/disease pressure/i)).toBeVisible();
  });

  test('Beneficial releases are validated against crop and pest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no beneficial release picker validates a species against the active crop and pest (results stage 2: the engine refuses INCOMPATIBLE_BENEFICIAL before any charge)',
    );
    await expect(
      office.getByText(/does not target the active pest/i),
    ).toBeVisible();
  });

  test('The field seam is visually distinct from a protected structure asset.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no greenhouse seam exists on any field, so it is never shown separately from the structure asset (which is projected as counts only)',
    );
    await expect(
      office.getByRole('region', { name: 'Field seam' }),
    ).toBeVisible();
  });

  test('Cold nights, controller faults and storms are observable and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no cold-night, vent-controller fault or storm state with a recovery action is rendered - the fault returned by the status action is not projected to the card (results: G2-06 Medium - a heater fault raises disease but the protected frost buffer still saves the crop)',
    );
    await expect(office.getByText(/vent controller failed/i)).toBeVisible();
  });

  test('Produce sent to storage is gated by capacity.', async ({ page }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no produce-to-storage handoff from the greenhouse exists, so no capacity gate is applied (the cooler gate only appears at settlement)',
    );
    await expect(
      office.getByRole('region', { name: 'Cooler capacity' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay a greenhouse week and show disease changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a greenhouse week or its disease changes',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw field or tool id appears; greenhouse actions read as Set climate, Scout and Release.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: field rows print raw ids, and no greenhouse action group reading Set climate, Scout and Release exists',
    );
    await expect(
      office.getByRole('region', { name: 'Greenhouse actions' }),
    ).toBeVisible();
  });

  test('Setpoints default to the current climate and are clamped with a visible reason, never silently.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no setpoint editor, so nothing defaults to the current climate or explains a clamp (results stage 2: an out-of-range setpoint is a VALIDATION_ERROR with no write)',
    );
    await expect(
      office.getByRole('region', { name: 'Setpoint editor' }),
    ).toBeVisible();
  });

  test('Invalid beneficial species are listed, disabled and explained, with a valid alternative offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no species picker lists invalid beneficials with a reason or suggests a valid alternative',
    );
    await expect(office.getByText(/valid alternative/i)).toBeVisible();
  });

  test('The night advance ends in a receipt with climate, disease before/after and energy/water cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no night advance for a greenhouse can run, so no receipt with climate, disease before/after and energy/water cost is produced (results: G2-03 Medium - the greenhouse consumes no water at all)',
    );
    await expect(
      office.getByRole('region', { name: 'Night receipt' }),
    ).toBeVisible();
  });

  test('A test asserts a high-humidity setpoint raises the disease factor on the next night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fields(page);
    await expect(office.getByText('Field records')).toBeVisible();
    test.fail(
      true,
      'gap: no humidity setpoint can be set and no next-night disease factor is shown, so the causal assertion cannot run (results stage 3: humidity above 78% raises the factor in the engine)',
    );
    await expect(office.getByText(/disease factor/i)).toBeVisible();
  });
});
