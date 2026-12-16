import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Multi-year climate regime - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the climate desk with the regime ribbon
 * (this year plus prior years), the almanac card, the planting planner's
 * regime-fit hint and journal notes at a regime change.
 *
 * Analysis (Partially supported): the engine persists a catalog-backed
 * multi-year regime with duration, severity, wet/dry persistence and whiplash
 * suppression, and get_climate can report it, but Guided Farm shows only a raw
 * one-word chip; there is no ribbon, almanac sentence, year detail, regime-fit
 * hint, pin dialog or regime recap.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/multi-year-climate-regime-farmer):
 * PASS WITH GAPS - the regime is real and catalog-backed, persists with bounded
 * history and whiplash suppression, and shifts daily weather; findings 1 high,
 * 4 medium, 3 low (C-01..C-08).
 */
const prompt = loadPrompt('environmental-prompts/19-multi-year-climate-regime-farmer.md');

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
  test('The climate desk shows the current regime label, prior years and the catalog source.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    await expect(strip.getByText('7-day outlook')).toBeVisible();
    // Results layer: get_climate really publishes the regime, bounded history
    // and the catalog definition.
    await engineSession(page, async (sessionId) => {
      const climate = await submitTurn(page.request, sessionId, [
        { name: 'get_climate' },
      ]);
      expect(climate.ok).toBe(true);
      const text = JSON.stringify(climate);
      expect(text, 'the regime record is published').toMatch(
        /"regimeId"|"kind"/,
      );
      expect(text, 'bounded history is published').toContain('"history"');
      expect(text, 'the catalog definition is joined').toContain(
        '"definition"',
      );
    });
    test.fail(
      true,
      'gap: the strip renders only `regime {kind}` from forecastBand.regime with no catalog name or meaning; the persisted history is invisible in Guided Farm and no surface states that a wet regime lasts 1-3 years (C-04: the catalog probabilities sum to 0.90, so neutral is realized ~0.60)',
    );
    await expect(strip.getByText(/prior year/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(strip.getByText(/catalog:?/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Persistence and whiplash are explained in plain language at the year detail.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    // Results layer: a regime is a persisted record with an end date.
    await engineSession(page, async (sessionId) => {
      const climate = await submitTurn(page.request, sessionId, [
        { name: 'get_climate' },
      ]);
      expect(climate.ok).toBe(true);
      expect(
        JSON.stringify(climate),
        'the regime carries its end boundary',
      ).toMatch(/endsYearIndex|endsDay/);
    });
    test.fail(
      true,
      'gap: whiplash suppression rewrites the candidate to neutral silently, with no notice, journal line or glossary entry, and no year-detail drawer explains persistence; C-03 shows suppression collapses heat into dry and cool into wet, and C-08 shows a suppressed year carries a non-catalog regime id so get_climate returns definition: null',
    );
    await expect(strip.getByText(/whiplash/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The outlook is shown as an uncertain band, never a point forecast.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip.getByText('7-day outlook')).toBeVisible();
    await expect(strip.getByText('estimate · seeded')).toBeVisible();
    test.fail(
      true,
      'gap: the 7-day weather outlook carries an 80% band, but no regime outlook exists - next year has no band and no confidence word, and the UI must not run the generator to invent one (C-01: no planning tool or forward outlook consumes the regime)',
    );
    await expect(strip.getByText(/regime outlook/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(strip.getByText(/confidence/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The planting planner shows a regime-fit estimate with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: harvest readiness reasons cover stage, GDD and moisture only; no crop or action hint mentions the regime, so there is no fit chip (good / neutral / poor) with a reason (C-01: no crop/planting surface consumes the regime)',
    );
    await expect(office.getByText(/regime.fit/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The advanced regime form is reachable in Manual and the cockpit.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Regime');
    // Results layer: the read-only get_climate tool answers, so the read path
    // exists even though no pin/inspect control does.
    await engineSession(page, async (sessionId) => {
      const climate = await submitTurn(page.request, sessionId, [
        { name: 'get_climate' },
      ]);
      expect(climate.ok, 'get_climate is registered and read-only').toBe(true);
    });
    test.fail(
      true,
      'gap: get_climate is only a generated specialist form in the All-tools index and is read-only; no pin tool is registered and `climateRegimeSequence` has no tool wrapper, so neither Manual nor a cockpit can pin or inspect a run (C-02: the multi-year helpers have no production caller)',
    );
    await expect(
      page.getByRole('button', { name: /regime/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('An unpublished outlook shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: no climate surface owns an outlook at all, so no surface can say the outlook is unavailable with its reason',
    );
    await expect(strip.getByText(/outlook unavailable/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Pinning a regime ends in an in-dialog receipt naming the year, regime, seed and that only the practice run changed.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Regime');
    test.fail(
      true,
      'gap: get_climate is read-only and no pin action exists, so no receipt can name the year, regime, seed or the practice-run-only scope',
    );
    await expect(page.getByText(/practice run only/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The pin dialog bounds the year to the run's years, lists regimes from the catalog with their meaning, and prefills the seed.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Regime');
    test.fail(
      true,
      'gap: there is no pin dialog - no bounded whole-number year input, no catalog regime picker with one-line meanings and no seed field prefilled from the run',
    );
    await expect(page.getByRole('dialog', { name: /regime/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing outlook reads "Outlook unavailable" with its reason, distinct from a neutral regime.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: no outlook is rendered at all, so its unavailable state cannot be shown distinctly from a neutral regime (the distinction the prompt asks for)',
    );
    await expect(strip.getByText(/outlook unavailable/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The ribbon at 360 px has no horizontal overflow, the pin dialog is axe serious/critical clean, and each chip's accessible name is its visible text.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: there is no regime ribbon and no pin dialog, so neither their 360 px fit nor their accessible names can be checked',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(
      page.getByRole('region', { name: /regime ribbon/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: the same seed reproduces the same regime sequence.', async ({
    page,
  }) => {
    const request = page.request;
    const first = await createSession(request, { seed: 'ux-regime-repeat' });
    const second = await createSession(request, { seed: 'ux-regime-repeat' });
    try {
      const bandOf = async (sessionId: string): Promise<unknown> => {
        const detail = await sessionDetail(request, sessionId);
        const context = detail.context as unknown as {
          weather?: { today?: { forecastBand?: unknown } };
        };
        return context.weather?.today?.forecastBand;
      };
      const a = await bandOf(first.sessionId);
      const b = await bandOf(second.sessionId);
      expect(a, 'the run should publish a regime band').toBeDefined();
      expect(b, 'the same seed should reproduce the same regime').toEqual(a);
      // Results layer: the persisted regime record is also seed-reproducible.
      const climateOf = async (sessionId: string): Promise<unknown> => {
        const result = await submitTurn(request, sessionId, [
          { name: 'get_climate' },
        ]);
        expect(result.ok).toBe(true);
        return (result.results[0]?.details as { regime?: unknown } | undefined)
          ?.regime;
      };
      const regimeA = await climateOf(first.sessionId);
      const regimeB = await climateOf(second.sessionId);
      expect(regimeA, 'get_climate publishes the regime record').toBeDefined();
      expect(regimeB, 'the same seed reproduces the same regime record').toEqual(
        regimeA,
      );
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
  });
});
