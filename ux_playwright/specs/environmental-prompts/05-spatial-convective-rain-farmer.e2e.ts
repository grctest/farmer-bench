import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Spatial-convective-rain farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map on the Field desk with field
 * pins, zones and a storm overlay; a Storm footprint card; a per-field Rain
 * gauge card; a Diversification planner comparing layouts; and the season
 * recap's exposure panel.
 *
 * Analysis (Partially supported): Partially supported - the engine already
 * draws a convective cell, resolves rain per field by distance with a
 * published correlation scale, persists per-field rain totals and field
 * coordinates, and even exposes a pairwise exposure tool; but every
 * field-facing surface is a flat card grid with no positions, zones or storm
 * overlay, per-field rain is never compared side by side, and the exposure
 * tool has no guided entry point.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/spatial-convective-rain-farmer):
 * overall READY-WITH-CAVEATS; 5 stages (discoverability gap on field location, the
 * storm never exposed, decay applied twice on the grid path, comparison geometric
 * only, profit not demonstrated); findings 0 critical, 0 high, 3 medium, 7 low.
 */
const prompt = loadPrompt('environmental-prompts/05-spatial-convective-rain-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The map shows each field's position, zone and distance before a layout decision.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // Elevation is the only position-like value the board publishes.
    await expect(office.getByText(/Microclimate.*elevation/i)).toBeVisible();
    // Engine authority: the observation does publish each field's centroid and
    // the opening fields carry zones, even though no component draws them.
    const { sessionId } = await createSession(page.request);
    try {
      const context = (await turnContext(page.request, sessionId)) as unknown as {
        fields?: readonly { locationM?: { xM?: number; yM?: number } }[];
      };
      const field = context.fields?.[0];
      expect(
        field?.locationM?.xM,
        'the observation publishes the field centroid',
      ).toBeDefined();
      expect(field?.locationM?.yM).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no farm map - the Field desk is a card grid and each field publishes locationM only in the engine payload, never as a pin, zone or distance; get_field_status does not even publish locationM or gridRef (stage 1)',
    );
    await expect(
      office.getByRole('region', { name: /Farm map/ }),
    ).toBeVisible();
  });

  test('A storm card shows per-field rain sorted by distance from the cell centre.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Season rain .* mm/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no Storm footprint card exists - per-field rain is a scalar per block and the distance from a cell centre is never shown or sorted; the seeded cell is drawn but no tool returns convectiveCellForDay (SCR-06), and on the grid path the field and cell convective factors compound so the effective decay is roughly twice as steep (SCR-01)',
    );
    await expect(office.getByText(/distance from the cell centre/i)).toBeVisible();
  });

  test('Two neighbouring fields can be compared and their shared-weather state shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the farm opens with one field, and there is no compare tool or shared-weather chip - get_spatial_exposure is not curated; it already returns pairwise distanceKm and correlation, but no guided entry point exists (stage 4)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/shared weather/i)).toBeVisible();
  });

  test('The diversification planner compares spread and concentrated layouts with both flood and dry risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no diversification planner, no layout comparison and no flood or dry risk bars; the persona lens prices soil water directly instead of footprint dispersion (SCR-08) and no committed artifact measures a diversification delta (stage 5)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/concentrated/i)).toBeVisible();
  });

  test('Any correlation or cell value the engine does not publish shows an unavailable state, not a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The board is honest about the values it does not carry.
    await expect(
      office.getByText(/Drainage retention not reported\.|Drainage retained/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no correlation or cell value is shown at all, so no unavailable state exists for one either; the realized cell exposure is not observable through any tool (SCR-06)',
    );
    await expect(office.getByText(/correlation not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the map, gauge card or planner; fields are named with their hectares.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001 without a name or hectares, and there is no map, gauge card or planner; the observation row also omits locationM inside its microclimate block even though the sibling key exists one line above (stage 1)',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Distance is in km with one decimal, rain in mm, and every correlation is labelled an estimate with its scale.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toContainText(/\d+\.\d+mm/);
    // Collapse the popover so it cannot cover the Office entry point.
    await page.getByText('Run details').first().click();
    test.fail(
      true,
      'gap: distance in km with one decimal, and a correlation labelled an estimate with its scale, appear nowhere - there is no map or planner; the published correlation scale is 8.5 km (convectiveRainCorrelation = exp(-d / 8.5 km)) but the decay scale is never validated (SCR-04)',
    );
    const office = await fieldDesk(page);
    await expect(office.getByText(/\d+\.\d+ km/).first()).toBeVisible();
    await expect(office.getByText(/correlation estimate/i)).toBeVisible();
  });

  test('The planner shows both flood and dry risk for both layouts before the player acts on it, and the comparison persists as a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no planner, no risk bars for either layout, and no persistent comparison receipt; the exposure tool publishes geometry and an average correlation only, with no portfolio risk or diversified-versus-concentrated verdict (stage 4)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flood risk/i)).toBeVisible();
    await expect(office.getByText(/dry risk/i)).toBeVisible();
  });

  test('A field with no gauge reading shows "no reading", never 0 mm; an unpublished correlation says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Season rain .* mm/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-field gauge card, so a missing reading is not distinguished from 0 mm, and correlation is never mentioned; 24h/48h rain chips render only when rain is non-zero, which conflates zero with no reading',
    );
    await expect(office.getByText('no reading').first()).toBeVisible();
  });

  test('A test names the behaviour: two neighbouring fields under one cell receive different mm sorted by distance, and the list view matches the map.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: one field exists, there is no storm cell, no per-field mm table sorted by distance, and no list/map pair to compare; adjacent fields do not even share temperature anomalies because tempOffset is drawn independently per fieldId (SCR-02)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/sorted by distance/i)).toBeVisible();
    await expect(office.getByText(/list view/i)).toBeVisible();
  });
});
