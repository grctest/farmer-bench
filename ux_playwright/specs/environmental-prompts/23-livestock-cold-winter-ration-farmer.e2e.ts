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
 * Livestock cold winter ration farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk winter card, the Feed tab
 * and its ration panel, the Housing panel, the bedding row, the Weather strip
 * with wind-chill, Cold event cards, and the season recap.
 *
 * Analysis (Partially supported): wind chill, a cold-danger flag, feed and
 * water reserve meters in days, housing occupancy and a bedding-age badge are
 * visible, and shelter and microclimate settings exist as engine tools; but
 * there is no winter card with a stress gauge, no cold-uplift line on the
 * ration, no bedding stock or warmth rating, no cover days per feed and
 * bedding, and no winter recap.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer):
 * Partial - the cold chain is real (bands, wind-chill danger, species uplifts,
 * bedding multiplier, priced mortality); findings 1 high, 5 medium, 3 low
 * (CW-01..CW-09).
 */
const prompt = loadPrompt('environmental-prompts/23-livestock-cold-winter-ration-farmer.md');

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
  test('The winter card shows cold forecast, wind-chill and the danger threshold before losses.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    // The 7-day outlook already carries daily min/max temperatures.
    await expect(strip.getByText('7-day outlook')).toBeVisible();
    // Results layer: wind-chill, its danger threshold and the winter ration
    // are published by the engine.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
        { name: 'get_winter_ration' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'wind-chill and its threshold are published').toMatch(
        /windChillC|coldThreshold/,
      );
      expect(text, 'the winter ration projection is published').toMatch(
        /hayKgPerHeadDay|silageKgPerHeadDay|beddingKgPerHeadDay/,
      );
    });
    test.fail(
      true,
      'gap: there is no winter card; wind chill and cold danger are Grazing rows with no four-step stress gauge and no threshold marker in words, and the strip shows temperature but no wind-chill (CW-06: no forecast-driven cold alert, danger is same-day only)',
    );
    await expect(
      page.getByRole('region', { name: /winter card/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The species cold uplift appears as an explicit line on the ration, not folded into one number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    const tabs = page.getByRole('tablist', { name: 'Herd page sections' });
    await expect(tabs).toBeVisible();
    await tabs.getByRole('tab', { name: 'Feed' }).click();
    const ration = page.getByRole('region', { name: 'Ration' }).first();
    await expect(ration).toBeVisible();
    // Results layer: the uplift really raises hay/silage/bedding demand when
    // the temperature is below freezing.
    await engineSession(page, async (sessionId) => {
      const winter = await submitTurn(page.request, sessionId, [
        { name: 'get_winter_ration' },
      ]);
      expect(winter.ok).toBe(true);
      expect(
        JSON.stringify(winter),
        'the projection publishes the per-head winter demand',
      ).toMatch(/hayKgPerHeadDay|silageKgPerHeadDay/);
    });
    test.fail(
      true,
      'gap: the thermal intake factor is applied in the nightly tick but the Ration card never shows a cold-uplift line per species - demand looks arbitrary (CW-02: the uplift applies only inside the calendar winter; CW-03: it is flat and binary and ignores wind-chill)',
    );
    await expect(ration.getByText(/cold uplift/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Housing capacity and bedding stock are checked and shown before a move or allocation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity').first()).toBeVisible();
    // Results layer: housing occupancy and capacity are published per herd.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(JSON.stringify(status), 'housing capacity is published').toMatch(
        /housing|capacity/,
      );
    });
    test.fail(
      true,
      'gap: occupancy gauges exist, but the pen picker carries only id, name and capacity - no warmth rating, bedding status or occupants list - and bedding has an age badge but no stock (CW-01: confined housing assumes heated water the tick does not provide)',
    );
    await expect(office.getByText(/bedding stock/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Reserve cover in days is visible per feed and bedding and redraws when demand changes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      page.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // Results layer: reserve cover days are a real engine read.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(JSON.stringify(status), 'reserves are published').toContain(
        'reserves',
      );
    });
    test.fail(
      true,
      "gap: feed and water meters exist, but the pasture card explicitly refuses to compute days of cover and bedding has no meter at all - nothing redraws from a cold uplift (CW-07: status cover days use baseline feed, not the winter-uplifted need)",
    );
    await expect(page.getByText(/bedding cover/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A cold-driven loss names its cause and what shelter or feed was in place that night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: thermal mortality is computed per herd but no surface names a cold loss with the shelter in place - there is no cold event card and no attributed loss row (CW-06: danger is only same-day, so preparation happens after the loss)',
    );
    await expect(office.getByText(/cold exposure/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Housing assumptions (for example heated water) are labeled where the engine assumes them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity').first()).toBeVisible();
    test.fail(
      true,
      'gap: the housing card states no assumption it relies on and no detail panel lists assumptions - heated water exists only as a paddock row, so a benefit could be invisible or false (CW-01: winterRationForHousing assumes confined housing is heated while the tick freezes the trough)',
    );
    await expect(office.getByText(/heated water/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A housing move, bedding allocation or feed purchase ends in an in-dialog receipt with the pen, quantity, cost posted and cover days before -> after.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt reports the tool result - it names no pen, quantity, posted cost or cover days before -> after',
    );
    expect(receipt, 'the receipt should carry cover days').toMatch(
      /cover days/i,
    );
  });

  test("The pen picker shows capacity, occupants and warmth, and quantities are bounded unit-labelled steppers defaulted to the day's need.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity').first()).toBeVisible();
    test.fail(
      true,
      "gap: no pen picker shows capacity, occupants and warmth, and no bedding or ration stepper is bounded, unit-labelled or defaulted to the day's need",
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Housing');
    await expect(
      page.getByRole('dialog').getByText(/day's need/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A full pen is a disabled option reading "40 of 40 places taken", with a move-out offered.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity').first()).toBeVisible();
    test.fail(
      true,
      'gap: a full pen is only a percent badge - there is no pen option that stays disabled reading "places taken" and no move-out path listing occupants',
    );
    await expect(office.getByText(/places taken/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("Cover days are labelled \"at today's demand\" and redraw the moment the cold uplift changes them.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      page.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: no cover-days figure is labelled \"at today's demand\" and demand never redraws from a cold uplift (CW-07: the status read uses baseline feed)",
    );
    await expect(page.getByText(/at today's demand/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The Animals desk at 360 px has no horizontal overflow, the housing panel is axe serious/critical clean, and the stress gauge is announced with its threshold in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cold-stress gauge with a named level and threshold, so its accessible name cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /stress gauge/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: a cold-driven loss names cold exposure and the shelter in place that night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no loss record attributes a death to cold exposure, and no shelter-in-place figure accompanies it',
    );
    await expect(office.getByText(/shelter in place/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
