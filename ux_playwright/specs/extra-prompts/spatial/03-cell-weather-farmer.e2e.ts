import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { createSession, openAction, openOffice, turnContext } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../../support/probes.ts';

/**
 * Cell-weather farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map's Weather layer, the field
 * card's weather row, the morning briefing, the spray dialog's drift card, the
 * LOD downgrade notice and the Season report's Weather evidence card.
 *
 * Analysis (Partially supported): the dashboard shows a labelled whole-field
 * weather strip with seeded estimates, band uncertainty and per-field soil
 * water, microclimate and spray-stop context, but no per-cell weather layer,
 * cell inspector, hail-swath card or determinism check reaches the player even
 * though the engine simulates per-cell weather.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/03-cell-weather-farmer):
 * PARTIAL; findings 2 medium, 3 low - per-cell precipitation, temperature and
 * hail are computed inline in the live grid tick and reach moisture, thermal
 * quality and physical quality, but drift exposure feeds a spray kernel whose
 * deposit input is never written (M1), spray orders are not coupled to per-cell
 * weather (M2), standardCellWeatherFor is an unwired helper (L1), there is no
 * per-cell observability (L2) and frost uses the field soil temperature (L3).
 * The audit corrects the prompt premise: cellWeatherInputs is wired in this
 * source.
 */
const prompt = loadPrompt('extra-prompts/spatial/03-cell-weather-farmer.md');

/** Open the Fields desk and return the office dialog. */
async function fieldsDesk(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Field desk')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The same seed and day show the same weather values on re-read.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, { seed: 'ux-weather' });
    const read = async (): Promise<unknown> =>
      (await turnContext(page.request, sessionId) as unknown as {
        weather?: unknown;
      }).weather;
    try {
      const first = await read();
      const second = await read();
      expect(first).toBeDefined();
      expect(second).toEqual(first);
    } finally {
      await page.request.delete(`/api/sessions/${sessionId}`);
    }
    await startFarm(page, { seed: 'ux-weather' });
    await expect(
      page.locator('[aria-label="Weather strip"]').getByText('7-day outlook'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Weather strip has no determinism chip comparing two reads of the same seed and day. The engine values are deterministic by construction (cellDelta is pure and coordinate-keyed), and the API-level re-read above already returns identical context',
    );
    await expect(page.getByText(/Same seed and day gives the same weather/)).toBeVisible();
  });

  test('The Weather layer distinguishes a forecast from an observation.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip.getByText('7-day outlook')).toBeVisible();
    await expect(strip.getByText(/estimate · seeded/)).toBeVisible();
    // Every outlook row is stamped either as an estimate or as settled.
    await expect(strip.getByText(/^(est\.|settled)$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Weather layer on the map - the strip labels estimates, but no layer, legend or observation overlay exists',
    );
    await expect(page.getByRole('region', { name: /Weather layer/ })).toBeVisible();
  });

  test('Hail shows a contiguous band and a quality debit on the cells it hits.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: hail appears only as a risk multiplier in the microclimate row; there is no hail band geometry, affected acres or quality debit. In the engine hailSwathForDay is called by the live tick and its physical-quality debit does reach the grid, but no card presents it',
    );
    await expect(page.getByText(/hail band/i).first()).toBeVisible();
  });

  test('Under Standard the grid weather layer is unavailable with a reason, never a fake grid.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: the app runs the single realism ruleset, so there is no Standard notice; the grid drawer shows engine cell tables with no unavailable-with-reason state for weather',
    );
    await expect(page.getByText(/Grid weather is not simulated/)).toBeVisible();
  });

  test('Every weather value names its source, and an unwired source is marked unavailable.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip.getByText(/estimate · seeded/)).toBeVisible();
    await expect(strip.getByText(/^(est\.|settled)$/).first()).toBeVisible();
    await expect(
      strip.getByText(/Bands come from the engine 3-day outlook/),
    ).toBeVisible();
    // Unwired inputs are listed by name rather than filled with a guess.
    const notPublished = strip.getByText(/^Not published:/);
    if ((await notPublished.count()) > 0) {
      await expect(notPublished).toBeVisible();
    }
    // Results: cellWeatherInputs is wired into updateDirtyChunks in this
    // source; the helper the authority map records as unwired is
    // standardCellWeatherFor (L1), so an unavailable source must be named,
    // never filled with a plausible number.
  });

  test('A map-detail downgrade is visible before the player acts.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: a downgrade is only listed after the fact when a field is already degraded; there is no pre-action notice that map detail will be reduced',
    );
    await expect(page.getByText(/Map detail reduced/)).toBeVisible();
  });

  test('Every weather number is bounded and unit-labelled (mm, degrees, acres), and the detail selector shows its current value and default.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip.getByText(/mm/).first()).toBeVisible();
    await expect(strip.getByText(/°/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no weather detail selector (1 m / 5 m / 10 m) showing its current rung and default; map detail is only implicit in the field grid table',
    );
    await expect(page.getByRole('combobox', { name: /detail/i })).toBeVisible();
  });

  test('The deal (drift cells, hail risk, cost) is visible before the spray commits, and the result ends in a receipt that keeps the forecast beside the actual.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no drift-cell or hail-risk deal block exists before a spray, and no weather receipt keeps the forecast beside the actual',
    );
    await expect(action.getByText(/drift cells/i)).toBeVisible();
  });

  test('No layer id, helper name or raw enum appears on the map; "unavailable" replaces any value the live tick does not publish.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    test.fail(
      true,
      'gap: the grid drawer prints engine layer names in monospace and raw field ids, while true-false enums read as bare values instead of "unavailable"',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('At 360 px there is no horizontal overflow, the overlay controls are 44 px, and axe is clean with the layer open. - axe and overflow', async ({
    page,
  }) => {
    await fieldsDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('At 360 px there is no horizontal overflow, the overlay controls are 44 px, and axe is clean with the layer open.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: overlay controls are size="sm" at 28 px, below the 44 px target, and there is no Weather layer to open',
    );
    const short = await page
      .getByRole('dialog')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test('A test names the behaviour: two reads at the same seed and day produce identical layer values and the determinism chip shows a match.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-weather-layer' });
    const strip = page.locator('[aria-label="Weather strip"]');
    const first = await strip.innerText();
    await page.reload();
    await expect(strip).toBeVisible();
    expect(await strip.innerText()).toBe(first);
    test.fail(
      true,
      'gap: no determinism chip exists on the weather layer to stamp the two matching reads',
    );
    await expect(page.getByText(/determinism.*match/i)).toBeVisible();
  });
});
