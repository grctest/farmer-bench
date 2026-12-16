import type { Locator, Page } from '@playwright/test';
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
 * Field zones - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Zones" tab on every field detail; a zone
 * overlay on the farm map; a zone briefing card in the inbox when something
 * differs; zone chips on the field card.
 *
 * Analysis (Partially supported): zones are real in the engine (1-6 bounded
 * layouts, per-zone soil, per-zone commits, zone-scoped plant/spray/harvest)
 * and the dashboard reads them in a Zone board, strip overlay and grid
 * telemetry, but there is no way to create or edit zones from the UI
 * (`define_management_zones` loses its plan and samples fields in the generic
 * form), no yield-potential band, no zone picker, and no rollup that names a
 * lagging zone.
 *
 * Results (prompt_results/entity-readiness/land/field-zones): partially
 * ready; stages 1-12 audited, 10 functional, 1 partially functional (7) and
 * 1 not verifiable (12); findings 2 medium, 3 low - zone planting hardcodes a
 * soil-class multiplier of 1 (FZ-01) and zone soil writes never roll up into
 * the field soil or the NAV bucket (FZ-02).
 */
const prompt = loadPrompt('plan-prompt/land-07-field-zones.md');

/** Open the Field desk, where the zone board renders. */
async function fieldDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can create, edit and use zones without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    // The per-field environment section is a real, semantic surface.
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: zone creation is a dead end in the UI - define_management_zones loses its plan and samples fields in the generic form (action-catalog.ts:2263-2295), so the player can open the dialog but never build a zone set',
    );
    await expect(
      office.getByRole('button', { name: /From samples/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The zone count and acre total are validated before the plan is saved.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no zone editor to validate - no 1-6 count guard, no acre counter against the field total and no save step',
    );
    await expect(
      page.getByText(/zones? cover .* of .* acres/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Each zone shows its soil, yield potential and current state.', async ({
    page,
  }) => {
    await fieldDesk(page);
    // Engine authority (stages 1 and 10): get_field_status with zone rows
    // publishes each zone's yield potential within the 0-200 bound.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: { include_zones: true } },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      const published = JSON.stringify(status.results[0]?.details);
      expect(published, 'zone rows are published').toMatch(/zones?/);
      const potentials = [
        ...published.matchAll(/"yieldPotentialPct":\s*(\d+(?:\.\d+)?)/g),
      ].map((match) => Number(match[1]));
      expect(potentials.length, 'each zone carries its yield potential').toBeGreaterThan(0);
      for (const potential of potentials) {
        expect(potential, 'yield potential stays within 0-200').toBeGreaterThanOrEqual(0);
        expect(potential, 'yield potential stays within 0-200').toBeLessThanOrEqual(200);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Zone board publishes acres, weight, stage, GDD, status, quality and nutrient (field-desk.tsx:758-796), but no soil texture and no yield-potential band per zone - yieldPotentialPct never reaches ZoneRow',
    );
    await expect(page.getByText(/yield potential/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A zone-scoped order never becomes a whole-field order without an explicit choice.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: zoneId is a free-text field with no picker (entity-options.ts:171-199) and the preview shows no zone chips or selected acres, so a zone order looks like a field order until the receipt',
    );
    await expect(
      page.getByRole('region', { name: /zone-scoped order/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A blocked zone spray names the reason and the next valid date or zone.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the engine refuses with ZONE_NOT_MATURE carrying GDD or cuts (crop-zones.ts:1238-1305) and language.ts has no zone entries, so the dialog shows a bare code with no next valid date; FZ-04 adds that the per-zone spray state the gate reads is never persisted',
    );
    await expect(
      page.getByText(/next valid date|spray interval/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The field rollup names any lagging zone instead of hiding it in an average.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the rollup is an average - the board headline says quality is acre-weighted (field-desk.tsx:747-751) with no outlier call-out, exactly the failure the prompt names; FZ-05 shows the published yield factor is display-only, FZ-01 prices zone stands with a class multiplier of 1 and FZ-02 never feeds zone soil into the field rollup',
    );
    await expect(
      page.getByText(/lagging zone|Zone \d+ is at/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Zone histories survive into the next season.', async ({ page }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: season history is per field (crop-plan.ts:1018-1087) and the zone board shows current stage and GDD only (field-desk.tsx:826-833) - no per-zone history is retained or shown',
    );
    await expect(page.getByText(/zone history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Zones are readable by keyboard and screen reader.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    // The environment card is a labelled section, not a bare canvas.
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the zone board is a read-only telemetry table with no keyboard-editable table alternative, and zone editing is unavailable',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Zone' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The zone editor and zone orders share one shell, and no tool name, JSON or raw zone id appears where a zone name works.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no zone editor or zone-order dialog exists to share a shell; get_zone_detail and get_zone_alerts are uncurated specialist chips whose required zoneId must be typed (action-catalog.ts:2673-2696)',
    );
    await expect(
      page.getByRole('region', { name: /zone editor/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Yield potential is a bounded 0-200% control with a band word, and the acre counter shows the field total and the gap.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the engine caps and stores yieldPotentialPct (field-work-advisory.ts:76) but no component maps 82% to Good or shows a 0-200% slider, and no acre counter shows the field total and the gap',
    );
    await expect(
      page.getByRole('slider', { name: /yield potential/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Zone orders end in a receipt with the field total, and expected yield is labelled `est.` beside the settled rollup.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no zone-order receipt exists, and expected yield is never labelled est. beside a settled rollup',
    );
    await expect(
      page.getByRole('region', { name: /zone order receipt/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a zone-scoped order never silently becomes a whole-field order".', async ({
    page,
  }) => {
    await fieldDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the named zone-scoped order scenario has no surface or test',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /zone-scoped order/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
