import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceDay,
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Dryland / water-limited stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk's Water card (right, well,
 * storage), the Irrigation planner, the Weather strip with the frost card, the
 * Winter to-do list, and the season summary.
 *
 * Analysis (Partially supported): the Water desk is unusually complete for a
 * dry year (season limit/used/left, well flow, source comparison, a
 * stress-sorted irrigation planner, sensor confidence, frost/winterisation
 * watch and a settled-pass receipt), but the guided pass does not show the
 * stage weight or the season remainder it would leave, an unpublished right
 * balance renders as `0 ML left`, fields and sources are shown by raw id,
 * frost protection has no arm control, the yield factor and a
 * survivable/unwinnable verdict are never projected, so the binding constraint
 * is visible but its consequence is not.
 *
 * Results (prompt_results/testing-readiness/dryland-water-limited-stress-farmer):
 * playable but leaky; findings 0 high, 3 medium, 6 low, 1 info - DWL-01
 * re-purchase resets the year's used allocation, DWL-02 frost guard resolves
 * against different weather than frost kill and DWL-03 stage weight multiplies
 * delivered soil water (medium); DWL-04 unguarded paid arm, DWL-05 one-night-late
 * guard, DWL-06 capacity regression accepted by default, DWL-07 caller setbacks,
 * DWL-08 double burst across the year boundary and DWL-09 inclusive right expiry
 * (low); DWL-10 farm-wide irrigation-event cap (info).
 */
const prompt = loadPrompt('testing_prompts/08-dryland-water-limited-stress-farmer.md');

/** The farm office with the Water & Energy desk open. */
async function waterDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Frost watch & winterisation'),
  ).toBeVisible();
  return office;
}

/**
 * The `get_water_status` payload from the session inbox. The tool is a read,
 * so its result is kept in the inbox exactly as the engine returned it.
 */
async function waterStatus(
  page: Page,
  args: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    const result = await submitTurn(page.request, sessionId, [
      { name: 'get_water_status', args },
    ]);
    expect(
      result.ok,
      `get_water_status should answer: ${result.code}`,
    ).toBe(true);
    const detail = await sessionDetail(page.request, sessionId);
    const inbox = (detail.inbox ?? []) as readonly {
      tool?: string;
      ok?: boolean;
      raw?: string;
    }[];
    const entry = [...inbox]
      .reverse()
      .find((row) => row.tool === 'get_water_status' && row.ok === true);
    expect(entry?.raw, 'the inbox keeps the water status payload').toBeDefined();
    const parsed = JSON.parse(entry?.raw ?? '{}') as {
      data?: Record<string, unknown>;
    };
    return parsed.data ?? (parsed as Record<string, unknown>);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A purchase updates the annual limit, and an over-limit request is refused with the enabling tool named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The right is a real readout: limit, used and left, in megalitres.
    await expect(office.getByText(/ML/).first()).toBeVisible();
    // Engine authority: the water status publishes the catalog sources with
    // their annual limits, and the requirement it compares them against.
    const status = await waterStatus(page);
    expect(
      typeof status['requiredMl'],
      'the engine publishes the required volume',
    ).toBe('number');
    const sources = status['sources'] as readonly {
      annualLimitMl?: number;
      costCentsPerMl?: number;
    }[];
    expect(sources.length, 'the catalog sources are published').toBeGreaterThan(
      0,
    );
    expect(
      sources.every((source) => (source.annualLimitMl ?? 0) > 0),
      'every source carries its annual limit',
    ).toBe(true);
    const rights = status['rights'] as readonly {
      remainingLitres?: number;
    }[];
    if (rights.length > 0) {
      expect(
        rights.every((right) => (right.remainingLitres ?? -1) >= 0),
        'the remaining allocation is never negative',
      ).toBe(true);
    }
    test.fail(
      true,
      'gap: DWL-01 (Medium) - re-buying a right overwrites it with usedMl: 0 (acquireWaterRight), restoring the full annual allocation for the purchase price, so the annual cap is not a hard cap; and the over-limit refusal names at most one enabling action, not the full path',
    );
    await expect(office.getByText(/used .* not reset/i)).toBeVisible();
    await expect(
      office.getByText(/exceeds your remaining right/i),
    ).toBeVisible();
  });

  test('Every moisture figure is labeled measured or estimated with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The sensor card already says when it is guessing.
    await expect(
      office.getByText(/Sensor advice is an estimate, not truth/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only the sensor card carries the estimate warning - soil water, stress and stage weight print as bare numbers with no per-figure measured/estimated chip and no source label (water-desk.tsx:1493-1502; irrigation-pass-wizard.tsx:419)',
    );
    await expect(office.getByText(/^measured$/i).first()).toBeVisible();
    await expect(office.getByText(/^estimate$/i).first()).toBeVisible();
    await expect(office.getByText(/source:/i).first()).toBeVisible();
  });

  test('An irrigation preview shows litres, energy, stage weight and the season remainder.', async ({
    page,
  }) => {
    await startFarm(page);
    const planner = await openAction(page, 'irrigate');
    // The preview already states depth, acres, litres, kWh and cost.
    await expect(planner.getByText(/litres|L\b/).first()).toBeVisible();
    await expect(planner.getByText(/kWh/).first()).toBeVisible();
    await expect(planner.getByText(/\$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the preview lists depth, acres, volume, energy and cost only - stageWeight (water-plan.ts:1135) is badged on the table but not at confirm, and no line says what the pass leaves for the rest of the season or for the grain stage (irrigation-pass-wizard.tsx:388-417; :288-318 has limit/used, not after-pass remainder)',
    );
    await expect(planner.getByText(/stage weight/i)).toBeVisible();
    await expect(planner.getByText(/after this pass/i)).toBeVisible();
    await expect(planner.getByText(/grain stage/i)).toBeVisible();
  });

  test('A failed well or pump blocks irrigation with the two fixes offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const planner = await openAction(page, 'irrigate');
    await expect(
      planner.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard names at most one enabling action (language.ts:211-213 names repair or work order, irrigation-pass-wizard.tsx:479-511) - it does not offer the pump service and a generator together, and no blocked field stays listed disabled with its reason',
    );
    await expect(
      planner.getByRole('button', { name: /service.*pump/i }),
    ).toBeVisible();
    await expect(
      planner.getByRole('button', { name: /generator/i }),
    ).toBeVisible();
  });

  test('Frost protection states its cap and executes at Night from an Evening arm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The frost card names tonight's low and the winterisation deadline.
    await expect(office.getByText(/Tonight .* °C/)).toBeVisible();
    await expect(office.getByText(/Winterise by day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no arm control, no cap and no Night outcome on the frost card - arming is a generic manage_water_ops form; DWL-04 (Low) charges 18,000 cents without an eligibility check, DWL-05 (Low) protects the night after the one targeted, and DWL-02 (Medium) resolves the guard against different weather than the frost kill',
    );
    await expect(
      office.getByRole('button', { name: /arm frost protection/i }),
    ).toBeVisible();
    await expect(office.getByText(/cap|may still lose blooms/i).first()).toBeVisible();
    await expect(office.getByText(/armed for tonight|ran: saved|ran: capped/i)).toBeVisible();
  });

  test('A missed winterisation posts the documented charge.', async ({ page }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The documented burst charge is already shown as an estimate.
    await expect(office.getByText(/Burst repair estimate/)).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: DWL-08 (Low) - a burst can be charged twice across a year boundary because the Night check dedupes by field-year notice id and never consults burstActive; the desk shows one global estimate, no per-system charge and no next-season fix',
    );
    await expect(office.getByText(/charged once/i)).toBeVisible();
    await expect(office.getByText(/next season/i).first()).toBeVisible();
  });

  test('The season verdict states whether the configuration was survivable, without inventing numbers.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    // The recap exists and settles real numbers.
    await expect(recap.getByRole('heading').first()).toBeVisible();
    test.fail(
      true,
      'gap: no survivable/unwinnable water verdict is projected anywhere - the stress percentage is shown but never converted to a yield factor or a season verdict, and the recap carries a score like any other season',
    );
    await expect(recap.getByText(/survivable|unwinnable/i)).toBeVisible();
    await expect(recap.getByText(/yield factor/i)).toBeVisible();
  });

  test('No field id, pump id or raw tool name appears on the Water card or planner; fields and systems are picked by name with their status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The desk currently renders its engine ids.
    await expect(office.getByText(/F-001|WR-F-001|WELL-F-001/).first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: sources, rights, fields and sensors render their ids in monospace (water-desk.tsx:721,785,925,1036,1469,1725), and the wizard offers Well/River buttons rather than a pivot/drip/sub-surface system select by name and status',
    );
    await expect(office.getByText(/F-001|WR-F-001|WELL-F-001/)).toHaveCount(0);
    await expect(
      office.getByRole('combobox', { name: /system/i }),
    ).toBeVisible();
  });

  test('Volume is bounded by the right and the well, unit-labelled (litres or mm), and defaulted to the stage recommendation; the season remainder is shown before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const planner = await openAction(page, 'irrigate');
    // The volume input is present with its unit.
    await expect(planner.getByText(/mm|litres|L\b/).first()).toBeVisible();
    // Engine authority: well capacity and pumped-today depth are published
    // per field, so the volume really is bounded by the well.
    const status = await waterStatus(page, { plannedMm: 10 });
    const fields = status['fields'] as readonly {
      wellCapacityMmAtAcres?: number;
      pumpedTodayMm?: number;
    }[];
    expect(fields.length, 'the status lists the farm fields').toBeGreaterThan(0);
    for (const field of fields) {
      expect(
        Number.isFinite(field.wellCapacityMmAtAcres),
        'well capacity is a published number',
      ).toBe(true);
      expect(
        field.pumpedTodayMm ?? 0,
        'the day starts with no pumped depth',
      ).toBeGreaterThanOrEqual(0);
    }
    test.fail(
      true,
      'gap: the volume is not defaulted to the stage recommendation and no "after this pass" remainder is shown - the preview has limit/used, not the post-pass balance or reserve (irrigation-pass-wizard.tsx:288-318)',
    );
    await expect(planner.getByText(/recommended for this stage/i)).toBeVisible();
    await expect(planner.getByText(/remaining after/i)).toBeVisible();
  });

  test('Every moisture number is labelled measured or estimated with its source, and an unpublished value is "not measured", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(
      office.getByText(/Sensor advice is an estimate, not truth/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unpublished right balance renders as `unknown · 0 ML left of N ML` (irrigation-pass-wizard.tsx:242-246, `season.leftMl ?? 0`), the exact trust failure the prompt forbids; no figure reads "not measured"',
    );
    await expect(office.getByText(/not yet posted/i).first()).toBeVisible();
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The irrigation preview (litres, energy, stage weight, remainder) is visible before confirm, and the receipt repeats it.', async ({
    page,
  }) => {
    await startFarm(page);
    const planner = await openAction(page, 'irrigate');
    // The preview is before the confirm step.
    await expect(planner.getByText(/kWh/).first()).toBeVisible();
    await expect(
      planner.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview omits stage weight and the season remainder, and the settled receipt does not repeat them either - the receipt keeps litres and energy only',
    );
    await expect(planner.getByText(/stage weight/i)).toBeVisible();
    await expect(planner.getByText(/season remainder/i)).toBeVisible();
  });

  test('The planner and frost card are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await noOverflow360(page, { dialog: true });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the frost card has no arm button to be keyboard-complete, and the desk carries axe violations on its dense tables',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /arm frost protection/i }),
    ).toBeFocused();
  });
});
