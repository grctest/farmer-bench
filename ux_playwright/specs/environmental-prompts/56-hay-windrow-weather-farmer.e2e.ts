import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Hay windrow weather farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Forage desk - a windrow card with
 * moisture and trend, the weather strip, the bale dialog, the hay storage card
 * and the combustion alert. The windrow card and bale dialog carry the depth.
 *
 * Analysis (Partially supported): Partially supported - the Equipment desk's
 * forage planner already shows curing windrows with a moisture gauge against
 * the safe maximum, rain hits and risk days, a cure line and a bale-window
 * estimate, plus lot heating and combustion badges, but baling is a generic
 * work-order form with no storage capacity, provenance receipt or combustion
 * attribution.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/hay-windrow-weather-farmer):
 * stages 1-5 audited; findings 0 critical, 2 high, 9 medium, 6 low - the
 * weather -> windrow -> Night cure -> bale gate loop is wired (severe moisture
 * refused, capacity gated, provenance hay lot, combustion capped at 20%), but
 * the orientation read crashes on days 364-365 (H1), the forage seam bypasses
 * the regime-aware weather authority (H2) and floored spoilage never fires for
 * ordinary lots (M2).
 */
const prompt = loadPrompt('environmental-prompts/56-hay-windrow-weather-farmer.md');

/** Call one read-only tool through the API and return its details. */
async function call(
  page: Page,
  name: string,
  args: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [{ name, args }]);
    expect(result.ok, `${name} answers: ${result.code}`).toBe(true);
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Windrow moisture and its trend are visible before cutting and baling.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The forage planner is real: a moisture gauge with the safe maximum as
    // its target, a cure line and a bale-window estimate
    // (equipment-desk.tsx:2729-2810).
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    // Engine authority (stage 1): the status read publishes the persisted
    // windrow moisture and the feed budget numbers.
    const status = await call(page, 'manage_forage', { action: 'status' });
    expect(typeof status['availableKg'], 'available forage is published').toBe(
      'number',
    );
    expect(typeof status['coverDays'], 'feed cover days are published').toBe(
      'number',
    );
    test.fail(
      true,
      'gap: the card prints a static moisture percentage with no drying-trend arrow or words and no reading age (ForageWindrowView carries no trend or reading day; protocol.ts:3181-3206); the status read also crashes past day 364 because the 3-day forecast is not clamped (H1)',
    );
    await expect(office.getByText(/moisture/i).first()).toBeVisible();
    await expect(office.getByText(/falling|rising|steady/i).first()).toBeVisible();
    await expect(
      office.getByText(/read this morning|reading age/i),
    ).toBeVisible();
  });

  test('The bale action refuses wet hay with a plain reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the Bale button opens the generic work-order form with only field_id prefilled, so the engine's wet-hay refusal and threshold are never stated before submit (equipment-desk.tsx:2646-2659; forage.ts:1005-1045); the engine refuses at WET_BALING_SEVERE_MOISTURE_PCT 22% before any mint (stage 4)",
    );
    await expect(office.getByText(/too wet to bale/i)).toBeVisible();
    await expect(office.getByText(/safe moisture/i)).toBeVisible();
  });

  test('Storage capacity and lot provenance are shown in the bale dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    // Capacity is real and enforced: the storage readout publishes the same
    // per-kind capacities the baler gates on (barn 60 t, field 25 t, bag 35 t,
    // bunker 80 t) with a STORAGE_FULL refusal.
    const storage = await call(page, 'get_storage_status');
    const intake = (storage['intakeRules'] ?? {}) as Record<string, unknown>;
    const baleIntake = (intake['baleIntake'] ?? {}) as Record<string, unknown>;
    expect(baleIntake['refusalCode'], 'a full store refuses a bale').toBe(
      'STORAGE_FULL',
    );
    const kinds = (baleIntake['storage'] ?? []) as readonly Record<string, unknown>[];
    expect(kinds.length, 'each storage kind is listed').toBeGreaterThan(0);
    expect(
      kinds.every((kind) => typeof kind['capacityKg'] === 'number'),
      'each kind publishes its capacity in kg',
    ).toBe(true);
    test.fail(
      true,
      'gap: no bale dialog shows free storage capacity or the provenance it will record - FORAGE_STORAGE_CAPACITY_KG and the engine STORAGE_FULL payload never reach the desk (forage-constants.ts:22-29; forage.ts:1080-1120); capacity is a flat constant with no structure basis (M1)',
    );
    await expect(office.getByText(/free \d+ of \d+/i)).toBeVisible();
    await expect(office.getByText(/provenance/i).first()).toBeVisible();
  });

  test('Spoilage and combustion are attributed to a lot and its moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: combustion is a wordless badge - there is no moisture cause, capped loss or remaining quantity, and the overnight spoilage charge is not narrated on the windrow or lot (equipment-desk.tsx:2696-2701); spoilage is integer-floored so ordinary lots never lose (M2), and combustion risk never decays (M3)',
    );
    await expect(office.getByText(/combustion/i).first()).toBeVisible();
    await expect(office.getByText(/cap(ped)? loss/i)).toBeVisible();
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('A moisture label cannot be forged or overwritten.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lot row shows no storage, bale day or "recorded at bale time" note, so a player may expect to edit the moisture label - the no-overwrite rule is never shown',
    );
    await expect(
      office.getByText(/cannot be overwritten|provenance is fixed/i),
    ).toBeVisible();
  });

  test('No raw windrow or lot id appears; both are pickers showing moisture and free capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: windrow rows print the raw field id in mono, and no windrow or hay-lot picker exists',
    );
    await noEngineIds(page);
    await expect(
      page.getByText(/windrow picker|storage lot picker/i),
    ).toBeVisible();
  });

  test("Moisture is unit-labelled and read-only, with the reading's age and the threshold line beside it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no read-only moisture field is labelled with its reading age, and the threshold is a gauge target rather than a labelled line with its value',
    );
    await expect(office.getByText(/read-only/i).first()).toBeVisible();
    await expect(office.getByText(/reading age/i)).toBeVisible();
    await expect(office.getByText(/safe (max|moisture)/i).first()).toBeVisible();
  });

  test('The bale dialog previews capacity and expected loss, and ends in an in-dialog mint receipt or refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bale dialog exists - the generic form has no capacity or expected-loss preview and no in-dialog mint receipt or refusal stage',
    );
    await expect(office.getByText(/expected loss/i)).toBeVisible();
    await expect(office.getByText(/mint(ed)?|receipt/i).first()).toBeVisible();
  });

  test('A refused bale keeps the windrow curing and names the next check; provenance cannot be edited.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no refused-bale stage, so the next check is not named and the windrow curing state is not shown',
    );
    await expect(office.getByText(/keeps? curing/i)).toBeVisible();
    await expect(office.getByText(/next check/i)).toBeVisible();
  });

  test('A test names the wet-hay refusal and asserts no lot is minted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wet-hay refusal and the no-lot-minted outcome cannot be observed because no bale flow exists in the desk; the engine path does refuse before any mint (stage 4)',
    );
    await expect(office.getByText(/no lot (was )?minted/i)).toBeVisible();
  });
});
