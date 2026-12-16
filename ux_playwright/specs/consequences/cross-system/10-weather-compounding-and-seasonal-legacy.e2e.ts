import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openAction, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean } from '../../../support/probes.ts';

/**
 * Weather compounding and seasonal legacy - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip, the Field card, the Storm
 * card, the livestock climate card, the Work window planner and the Journal
 * Alerts.
 *
 * Analysis (Partially supported): the Weather strip already labels seeded
 * bands as estimates, the field board shows soil water, ponding, microclimate
 * and trafficability per field, water covers tile blowouts and winterisation,
 * and Pests exposes seedbank, carryover and resistance; but there is no
 * compound timeline, no forecast-versus-fact strip, no hail swath or frost
 * exposure, no herd climate card, no season-start legacy card and no
 * work-window planner for future days.
 *
 * Results (prompt_results/consequences/cross-system/10-weather-compounding-and-seasonal-legacy):
 * gates 9/10 pass (8 partial on F10-03); findings 3 medium (F10-01..03).
 */
const prompt = loadPrompt('consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md');

/** The home screen's weather strip. */
async function weather(page: Page) {
  await startFarm(page);
  const strip = page.locator('[aria-label="Weather strip"]').first();
  await expect(strip).toBeVisible();
  return strip;
}

/** The Field desk, where per-field conditions are published. */
async function fields(page: Page) {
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
  test('A forecast is always labelled as a projection and never mutates the farm.', async ({
    page,
  }) => {
    const strip = await weather(page);
    // The strip already calls its seeded forecast an estimate in words.
    await expect(
      strip.getByText(/an estimate, not a settled reading/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only the tMinC cell carries a p10-p90 band - precipitation, wind and hail print "band n/p", and there is no forecast-versus-fact line once a day settles',
    );
    await expect(strip.getByText(/projection|confidence/i).first()).toBeVisible();
    await expect(strip.getByText(/forecast .* settled/i)).toBeVisible();
  });

  test('A second compound step lands on the prior damage without a reset.', async ({
    page,
  }) => {
    const strip = await weather(page);
    test.fail(
      true,
      'gap: F10-01 - a second storm is a separate disaster card, never a step that shows the prior hail, lodging or frost damage it landed on and the loss it added; the campaign schedule is year-agnostic, so cross-year steps never fire',
    );
    await expect(strip.getByText(/compounding|compound/i).first()).toBeVisible();
    await expect(strip.getByText(/prior damage|accumulated/i).first()).toBeVisible();
  });

  test('Hail, frost and ponding are shown per field, not as a farm average.', async ({
    page,
  }) => {
    const office = await fields(page);
    // The field board is genuinely per field, ponding included.
    await expect(
      office.getByRole('region', { name: /^Field environment for/ }).first(),
    ).toBeVisible();
    await expect(office.getByText(/ponding/i).first()).toBeVisible();
    await expect(office.getByText(/microclimate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the board shows a frost-pocket offset and hail multiplier as static microclimate numbers - no frost exposure forecast, no hail swath, and a missing value is not labelled "not forecast"',
    );
    await expect(office.getByText(/not forecast/i).first()).toBeVisible();
  });

  test('Tile and pipe repairs post once and keep their record.', async ({
    page,
  }) => {
    const office = await fields(page);
    test.fail(
      true,
      'gap: tile rows show blowout and condition but carry no repair action and no once-only record, and the winterisation card has no per-line repair receipt',
    );
    await expect(office.getByText(/tile repair|pipe repair/i)).toBeVisible();
    await expect(office.getByText(/65,000|once/i).first()).toBeVisible();
  });

  test('The frost harvest gate agrees between the field and weather paths.', async ({
    page,
  }) => {
    const office = await fields(page);
    test.fail(
      true,
      'gap: no frost harvest gate is shown on the field card or the weather strip to compare - and F10-03 shows the gate reads regime-blind weather while settlement applies the climate regime',
    );
    await expect(office.getByText(/frost.*harvest|harvest.*frost/i)).toBeVisible();
    await expect(office.getByText(/gate and settlement agree|same temperature/i)).toBeVisible();
  });

  test('Soil, water, pest and perennial legacy persist into the next crop year.', async ({
    page,
  }) => {
    const office = await fields(page);
    test.fail(
      true,
      'gap: no field history shows soil, water, pest or perennial legacy carried into the next crop year, and there is no season-start legacy card',
    );
    await expect(office.getByText(/inoculum|seedbank/i)).toBeVisible();
  });

  test('Every planner row separates the forecast band (with confidence) from settled soil state.', async ({
    page,
  }) => {
    const office = await fields(page);
    test.fail(
      true,
      'gap: the work window planner is display-only with no day or operation picker, and no row puts a forecast band beside the settled soil state',
    );
    await expect(office.getByText(/forecast band/i)).toBeVisible();
    await expect(office.getByText(/confidence/i).first()).toBeVisible();
  });

  test('Irrigation is bounded by the water right and the field deficit, defaults to the deficit and is labelled in mm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    // The depth control is real and labelled in millimetres.
    await expect(
      action.getByLabel('Irrigation depth in millimetres'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the depth defaults to 12 mm, not the field deficit, and the slider is bounded 0-100 rather than by the water right and the deficit',
    );
    await expect(action.getByText(/field deficit/i)).toBeVisible();
    await expect(action.getByText(/water right/i).first()).toBeVisible();
  });

  test('The action dialog shows cost and missed-window consequence before confirm, and the receipt shows settled weather against the band.', async ({
    page,
  }) => {
    const office = await fields(page);
    test.fail(
      true,
      'gap: no action dialog states a missed-window consequence or shows settled weather against the band on its receipt',
    );
    await expect(office.getByText(/missed window/i)).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('The weather strip and compound timeline fit 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    const strip = await weather(page);
    await page.setViewportSize({ width: 360, height: 740 });
    const overflow = await strip.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    );
    expect(overflow, 'the weather strip must not scroll horizontally').toBeLessThanOrEqual(1);
    await axeClean(page);
    test.fail(
      true,
      'gap: the compound timeline does not exist, so its 360 px layout cannot be read as a stacked step list',
    );
    await expect(page.getByText(/compound timeline/i)).toBeVisible();
  });

  test('No forecast changes the farm by itself; only the settled day mutates it.', async ({
    page,
  }) => {
    const strip = await weather(page);
    test.fail(
      true,
      'gap: nothing on the strip states that a forecast is a projection that does not change the farm - the estimate line is the only honesty left',
    );
    await expect(strip.getByText(/does not change/i).first()).toBeVisible();
  });
});
