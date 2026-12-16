import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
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
 * Neighbour creek (Cedar Creek) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Neighbours card for Cedar Creek, the map
 * with the water body and setback band, manure and spray planners, and
 * water-rights notes.
 *
 * Analysis (Partially supported): Cedar Creek exists as a water-body neighbour
 * and the engine enforces class-aware manure setbacks and a 30 m water gate,
 * and the manure wizard previews a typed setback; but the field distances are
 * not projected to the player, the typed buffer never reaches the applying
 * tool, the client's flat rule can disagree with the engine's water class, and
 * there is no creek card or map band.
 *
 * Results (prompt_results/entity-readiness/workers/neighbour-creek): partially
 * functional; findings 0 high, 3 medium, 2 low; NC-M1 lets a declared field
 * distance shadow the creek's catalog distance, NC-M2 leaves the 30 m setback
 * advisory-only, and NC-M3 makes the bare neighbour id report a fabricated
 * neutral score.
 */
const prompt = loadPrompt('plan-prompt/workers-17-neighbour-creek.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the Manure desk and step the guided spread wizard to its gates. */
async function openSpreadGates(page: Page): Promise<Locator> {
  const office = await desk(page, 'Manure');
  await office.getByRole('button', { name: 'Guided spread' }).click();
  await office.getByRole('button', { name: 'Review' }).first().click();
  await expect(office.getByText('Pre-commit gates')).toBeVisible();
  return office;
}

/** Select the Cedar Creek record in the Neighbours directory. */
async function selectCreek(page: Page): Promise<Locator> {
  const office = await desk(page, 'Neighbours');
  await office.getByText('Cedar Creek').first().click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student applying manure near the creek sees the setback requirement before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSpreadGates(page);
    const water = office.getByLabel('Distance to water or well in metres');
    await expect(water).toBeVisible();
    await water.fill('10');
    // The typed distance is checked against the 30 m water minimum.
    await expect(
      office.getByText(/Water \/ well - 10 m - fail, needs 30 m/).first(),
    ).toBeVisible();
    // Engine authority (stage 4): the published gate knows the creek at its
    // catalog 0.4 km and requires 30 m, but it is advisory only.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_drift_risk', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const details = turn.results[0]?.details as
        | {
            waterSetback?: {
              neighbourId?: string;
              distanceM?: number;
              requiredM?: number;
              enablingTool?: string | null;
            };
          }
        | undefined;
      expect(details?.waterSetback?.neighbourId).toBe('neighbour-creek');
      expect(
        details?.waterSetback?.distanceM,
        'Cedar Creek is 0.4 km south',
      ).toBe(400);
      expect(details?.waterSetback?.requiredM).toBe(30);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the typed buffer never reaches apply_manure, which re-checks the field distance from state, and the client flat 30 m rule disagrees with the engine class-aware 60.96 m high-quality / 243.84 m Outstanding Iowa Waters requirement (NC-M1, NC-M2)',
    );
    await expect(office.getByText(/high-quality water.*61 m/i).first()).toBeVisible();
  });

  test('A blocked application names the creek, the distance and the fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSpreadGates(page);
    await office.getByLabel('Distance to water or well in metres').fill('10');
    // The block names the generic water row and offers a fix.
    await expect(
      office.getByText(/Pick another field or widen the buffer/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the setback row is generic ("Water / well"), never names Cedar Creek, and the fix does not distinguish a field change from a buffer change; NC-M2 finds the 30 m gate has no enforcing consumer',
    );
    await expect(office.getByText(/Cedar Creek/).first()).toBeVisible();
  });

  test('Standing changes are visible with a reason.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No standing change is on record|day \d+/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: causes are a flat per-event list with no change history or reason line beside the creek, and the complaint id is never offered for a response; NC-M3 returns a fabricated neutral score for the bare neighbour id and NC-L2 reports the default complaint magnitude rather than the applied delta',
    );
    await expect(
      office.getByText(/standing (fell|dropped|rose)/i).first(),
    ).toBeVisible();
  });

  test('The water body is shown as a counterparty with a working relationship, not a persona.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectCreek(page);
    // The creek is a water-body neighbour with working fields only.
    await expect(office.getByText('Water Body').first()).toBeVisible();
    await expect(
      office.getByText(/wife|husband|children|birthday|home life/i),
    ).toHaveCount(0);
    // Engine authority (stage 1): the catalog identity is a water body,
    // 0.4 km south, and it is the named setback neighbour.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_community', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const community = JSON.stringify(turn.results[0]?.details ?? {});
      expect(community).toContain('Cedar Creek');
      expect(community).toMatch(/"waterBody":true/);
      expect(community).toMatch(/"distanceKm":0\.4/);
      expect(community).toMatch(/"bearing":"south"/);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('No application near water can bypass the gate.', async ({ page }) => {
    await startFarm(page);
    const office = await openSpreadGates(page);
    await office.getByLabel('Distance to water or well in metres').fill('1');
    await expect(
      office.getByText(/Water \/ well - 1 m - fail, needs 30 m/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard offers "Apply anyway" after a blocked gate, and the engine commits the breach with reduced efficacy and a violation - there is no hard no-bypass gate; NC-M2 leaves the 30 m setback advisory-only while NC-M1 lets a declared field distance shadow the creek',
    );
    await expect(office.getByText(/Apply anyway/i)).toHaveCount(0);
  });

  test('No raw tool name, JSON or water-body id appears on the creek card; it says "Cedar Creek, water body - setback applies".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Cedar Creek').first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the Neighbours row prints a generic record id and kind, not "Cedar Creek, water body - setback applies"',
    );
    await expect(
      office.getByText(/Cedar Creek, water body - setback applies/),
    ).toBeVisible();
  });

  test('The buffer and field values are bounded and unit-labelled, and the required setback is shown beside the chosen buffer.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSpreadGates(page);
    const water = office.getByLabel('Distance to water or well in metres');
    await expect(water).toHaveAttribute('min', '0');
    await water.fill('10');
    await expect(
      office.getByText(/Water \/ well - 10 m - fail, needs 30 m/).first(),
    ).toBeVisible();
  });

  test('The application summary restates field, rate, buffer, distance and gate result before confirm, and a pass or refusal ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSpreadGates(page);
    test.fail(
      true,
      'gap: the wizard preview has no summary block with field, rate, buffer, distance and gate result, and a blocked application has no in-dialog receipt naming the creek, the distance and the required setback',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No inputs used/i)).toBeVisible();
  });

  test('A refused application states "No inputs used" and keeps the entered values for a retry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSpreadGates(page);
    await office.getByLabel('Distance to water or well in metres').fill('10');
    // The entered values survive the block...
    await expect(
      office.getByLabel('Distance to water or well in metres'),
    ).toHaveValue('10');
    test.fail(
      true,
      'gap: a refused application shows no "No inputs used" line - the only recovery copy is "Pick another field or widen the buffer"',
    );
    await expect(office.getByText(/No inputs used/i)).toBeVisible();
  });

  test('At 360 px the dialog does not overflow horizontally, axe is clean of serious/critical violations, and a test names the setback gate block.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSpreadGates(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the setback check is an advisory row, not a named gate block with a refusal receipt; NC-M2 shows no spray or application path enforces WATER_SETBACK_MIN_DISTANCE_M = 30',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No inputs used/i)).toBeVisible();
  });
});
