import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  runAction,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Field-microclimate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field desk with a Microclimate tab - a
 * profile card, a Morning compare strip, a Hail swath card, a Drydown chart;
 * the Harvest planner showing per-field moisture and frost gate; and the
 * season recap's field comparison.
 *
 * Analysis (Partially supported): the Field environment board prints each
 * field's frost-pocket offset, elevation, drydown and hail multiplier in one
 * line, and the engine publishes a per-field weather profile with
 * local-versus-regional comparison tools, but there is no Microclimate tab,
 * morning compare, hail swath card, drydown chart or sortable harvest planner.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/field-microclimate-farmer):
 * Workable with caveats - the profile reaches settlement on frost stand risk,
 * in-band hail and harvest moisture; findings 4 medium, 4 low (FMC-01..FMC-08).
 */
const prompt = loadPrompt('environmental-prompts/21-field-microclimate-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Each field's frost offset, elevation, hail multiplier and drydown rate are visible in plain words.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const fields = office.getByRole('region', {
      name: /Field environment for/,
    });
    await expect(fields.first()).toBeVisible();
    const count = await fields.count();
    expect(count, 'the opening farm has at least one field').toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const field = fields.nth(index);
      await expect(field, 'elevation in metres').toContainText(
        /elevation .* m/,
      );
      await expect(field, 'frost pocket offset in °C').toContainText(
        /frost pocket .* °C/,
      );
      await expect(field, 'hail multiplier as ×').toContainText(/hail ×/);
      await expect(field, 'drydown rate per day').toContainText(
        /drydown .*%\/day/,
      );
    }
    // Results layer: the published profile carries all four attributes and
    // says whether they were explicitly set.
    await engineSession(page, async (sessionId) => {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_field_microclimate', args: { fieldId: 'F-001' } },
      ]);
      expect(read.ok).toBe(true);
      const text = JSON.stringify(read);
      for (const key of [
        'frostPocketOffsetC',
        'relativeElevationM',
        'hailRiskMultiplier',
        'drydownRatePctPerDay',
        'explicit',
      ]) {
        expect(text, `the profile publishes ${key}`).toContain(key);
      }
    });
    test.fail(
      true,
      'gap: the profile is one terse line per field - "Frost pocket: 1.8 °C colder on still nights" is never spelled out, no value is tagged as an estimate, and an implicit profile prints engine defaults as if measured (FMC-02: fields acquired by lease or auction get no microclimate profile)',
    );
    await expect(fields.first()).toContainText(/colder on still nights/i, {
      timeout: 2_000,
    });
  });

  test('A regional forecast visibly resolves into different per-field values with the cause named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeVisible();
    // Results layer: the tool already returns local weather beside the
    // regional signal - the Guided surface just does not show it.
    await engineSession(page, async (sessionId) => {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_field_microclimate', args: { fieldId: 'F-001' } },
      ]);
      expect(read.ok).toBe(true);
      const text = JSON.stringify(read);
      expect(text, 'local weather is published').toContain('localWeather');
      expect(text, 'the regional signal is published').toContain(
        'regionalPrecipMm',
      );
    });
    test.fail(
      true,
      'gap: get_field_microclimate returns local rain/temperature/wind versus the regional signal, but no Guided surface shows both side by side and WeatherDayView is farm-wide only',
    );
    await expect(
      office.getByRole('region', { name: /morning compare/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The same hail swath damages fields differently and the card attributes it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the multiplier is engine-applied and printed as `hail ×1.4`, but no swath record, hit list or per-field damage table reaches the UI, so hail reads as bad luck (FMC-07: the background branch ignores the multiplier, and FMC-05 splits the profile identity from the swath geometry)',
    );
    await expect(office.getByText(/hail swath/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The drydown chart shows per-field moisture trajectories toward equilibrium.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toContainText(/drydown/);
    // Results layer: the harvest outlook already predicts field moisture and
    // hail risk from the profile.
    await engineSession(page, async (sessionId) => {
      const outlook = await submitTurn(page.request, sessionId, [
        { name: 'get_field_harvest_outlook', args: { fieldId: 'F-001' } },
      ]);
      expect(outlook.ok).toBe(true);
      expect(
        JSON.stringify(outlook),
        'the outlook reads the field moisture and hail risk',
      ).toMatch(/moisture|hailRiskMultiplier/i);
    });
    test.fail(
      true,
      'gap: only the drydown rate is printed as a number; there is no chart with an equilibrium line or a harvest-safe band, and no text table equivalent (FMC-08: the drydown window weather is regional, not field-resolved)',
    );
    await expect(
      office.getByRole('region', { name: /drydown chart/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The harvest planner sequences fields by moisture and frost risk, and the frost gate blocks with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: harvest readiness is one active field with reasons - there is no sortable multi-field list by moisture or frost risk, no frost gate column and no reorder control (FMC-01: the harvest frost gate is regional and ignores the field profile)',
    );
    await expect(office.getByText(/frost gate/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Any profile value the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeVisible();
    // Results layer: an implicit profile is published with explicit: false
    // rather than hidden.
    await engineSession(page, async (sessionId) => {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_field_microclimate', args: { fieldId: 'F-001' } },
      ]);
      expect(read.ok).toBe(true);
      expect(JSON.stringify(read)).toContain('"explicit"');
    });
    test.fail(
      true,
      'gap: an implicit profile prints engine defaults (0, 0, 1) with no "implicit" note, no value is tagged as an estimate, and no profile value has an unavailable state (FMC-06: set_field_microclimate advertises a price and latitudeDeg it does not settle)',
    );
    await expect(
      office.getByText(/implicit|not explicitly set/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The harvest order ends in an in-dialog receipt with the field, moisture, grade, dockage and gate state, and the planner row updates from it.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt names the outcome but not the field, moisture, grade, dockage or gate state, and no planner row updates from it',
    );
    expect(receipt, 'the receipt should carry the gate state').toMatch(
      /gate state/i,
    );
  });

  test('The planner is keyboard-sortable and reorderable with announced positions, and the confirm dialog lists the numbered field order with moisture, gate and grade plus a machine picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harvest planner exists, so no sort or move control announces a position, and no confirm dialog lists numbered fields with moisture, gate and grade plus a machine picker',
    );
    await expect(office.getByRole('button', { name: /move up/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test("A frost-gated field's lock carries its temperature, threshold and next safe estimate.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the frost-pocket offset is a bare number and the only frost gate is on the Nursery card - no field lock carries the field's temperature, the threshold or the next safe estimate (FMC-01: the field-level frost gate delegate has no production caller)",
    );
    await expect(office.getByText(/next safe/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing drydown rate reads "cannot be projected", distinct from a slow rate, with measured moisture kept.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the missing drydown rate has no "cannot be projected" state, and no measured moisture points are kept beside the projection (a zero rate silently falls back to the calibrated default)',
    );
    await expect(office.getByText(/cannot be projected/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The Field desk at 360 px has no horizontal overflow, the planner is axe serious/critical clean, and the drydown chart has a text table equivalent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no harvest planner and no drydown chart, so neither the planner axe run nor a chart text-table equivalent can be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /drydown chart/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: reordering by frost risk changes the numbered confirm order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no sortable harvest planner and no numbered confirm order, so reordering by frost risk cannot change it',
    );
    await expect(office.getByText(/sort by frost/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
