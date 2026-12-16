import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Bee-foraging-weather farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk hive cards (forage index,
 * flyable badge), the Forage window strip on the Weather card, the harvest
 * dialog and the pollination contract card. a first-run "flight day" tutorial
 * card when the first hive is placed, and a Journal alert whenever a flight
 * gate closes or reopens.
 *
 * Analysis (Partially supported): the engine publishes a per-hive forage index
 * built from temperature, wind, rain, frost, bloom, smoke and drought, and the
 * Apiary desk's Forage tab shows today's weather inputs and a per-hive gauge,
 * but there is no flyable badge, no gate named when the window closes, no
 * seven-day forage strip, no harvest or feed dialog tied to the window, and no
 * season chart.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/bee-foraging-weather-farmer):
 * verdict Partially ready; findings 0 high, 4 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/32-bee-foraging-weather-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each hive card shows temperature against its band, rain, wind and the forage index.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Forage');
    // The report's Evidence column: rain and wind with units already ship on
    // the Forage tab, beside the raw max/min temperature and the hive gauge.
    await expect(apiary.getByText('Weather inputs today')).toBeVisible();
    await expect(apiary.getByText('Max temp')).toBeVisible();
    await expect(apiary.getByText('Min temp')).toBeVisible();
    await expect(apiary.getByText('Wind')).toBeVisible();
    await expect(apiary.getByText('Rain')).toBeVisible();
    await expect(apiary.getByText(/m\/s/).first()).toBeVisible();
    await expect(apiary.getByText(/mm/).first()).toBeVisible();
    await expect(apiary.getByText(/°C/).first()).toBeVisible();
    await expect(apiary.getByText('Engine forage index')).toBeVisible();
    test.fail(
      true,
      'gap: the hive card publishes only `forage N%`; the temperature band (12/32/35 °C) with a "you are here" marker and the flyable state are not published - the tab itself says "Per-gate breakdowns are not published", while the engine bands are 12/32/35 °C, 4 m/s wind and 5 mm rain (results stage 3)',
    );
    await expect(apiary.getByText(/temperature band/i)).toBeVisible();
  });

  test('Flyable and non-flyable days are distinguished, with the deciding gate named.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Hives: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no flyable/grounded day state or deciding gate exists; the engine already distinguishes them (forageIndex is 0 above 5 mm rain and 0.2 outside 12-35 °C, results stage 3) but the apiary shows one forage index and no flight-window strip',
    );
    await expect(apiary.getByText(/flyable/i).first()).toBeVisible();
  });

  test('Honey gain visibly rises on optimal days and falls on cold, hot, wet or windy days.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: the Apiary desk shows only a honey total; results stage 4 says no per-day nectar-flow history is published, and F32-02 scores honey and pollination from two inconsistent weather models, so optimal and blocked days cannot be compared',
    );
    await expect(apiary.getByText(/honey gain \d+ kg/i).first()).toBeVisible();
  });

  test('The harvest preview uses weather-depressed nectar, and the ticket shows grade and capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Hives: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the harvest action has no weather-depressed nectar estimate, no grade preview and no capacity meter; the apiary publishes no harvest ticket, and F32-04 shows grade never follows foraging weather (only smoke taint links weather to grade)',
    );
    await expect(apiary.getByText(/weather-depressed/i)).toBeVisible();
    await expect(apiary.getByText(/capacity/i).first()).toBeVisible();
  });

  test('Pollination overlap shows a weather effect only when the engine publishes one; otherwise an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    // The report calls this a supported, honest unavailable chip: no weather
    // factor reaches the UI, so the card says exactly that. Results stage 5
    // adds that the live path is canonicalPollinationFactor while the
    // published pollinationForageWeather helper is dead (F32-05).
    await expect(
      apiary.getByText(
        /Weather risk stays unavailable until the engine publishes a factor\./,
      ),
    ).toBeVisible();
    await expect(apiary.getByText(/weather risk \d+%/i)).toHaveCount(0);
  });

  test('The season recap answers whether weather was consequential or cosmetic.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap lists weather rows but never answers whether the forage weather changed the apiary outcome; results stage 7 finds the mechanics live but incoherent (mis-dated calendar, two weather models, no weather-to-grade link), with no honey gained/lost against flyable days',
    );
    await expect(
      recap.getByText(/weather was (consequential|cosmetic)/i),
    ).toBeVisible();
  });

  test("Hive, site and bloom source are pickers; feed amount and harvest frames are bounded by the hive's stores and capacity.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(
      apiary.getByText(/No hives to site yet\. Place a hive near water and away from spray routes\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no feed or harvest form is reachable from the Apiary desk with a hive picker, a default feed amount or frames bounded by stores; results stage 6 notes harvest capacity is real but booked, not derived from the day nectar',
    );
    await expect(apiary.getByRole('combobox', { name: /hive/i }).first()).toBeVisible();
    await expect(apiary.getByText(/days of cover/i)).toBeVisible();
  });

  test('Every non-flyable day names the gate that closed and the value against its limit.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Forage');
    await expect(apiary.getByText('Weather inputs today')).toBeVisible();
    await expect(
      apiary.getByText(/Per-gate breakdowns are not published\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no grounded-day line names a gate or a value against a limit; the Forage tab publishes raw weather inputs without thresholds, though the engine gates are 12/32/35 °C, 4 m/s wind and 5 mm rain (results stage 3)',
    );
    await expect(
      apiary.getByText(/above the \d+ (km\/h|mm|°C) limit/i),
    ).toBeVisible();
  });

  test("The harvest estimate is labelled weather-depressed and an estimate until the ticket settles, and the ticket keeps the preview's rows.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Hives: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no harvest estimate or settled ticket in the apiary, so the estimate label and the preview rows cannot be compared; F32-04 also leaves foraging weather out of the grade',
    );
    await expect(apiary.getByText(/weather-depressed/i).first()).toBeVisible();
    await expect(apiary.getByText(/ticket/i).first()).toBeVisible();
  });

  test('The Apiary desk and harvest dialog at 360 px have no horizontal overflow, with 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    await noOverflow360(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    test.fail(
      shortTargets.length > 0,
      'gap: the shared button sizes are 32 px tall (h-8), below the 44 px target the prompt promises for Feed and Harvest',
    );
    expect(
      shortTargets,
      'every action target is at least 44 px tall',
    ).toEqual([]);
  });

  test('Axe reports no serious or critical violations with the harvest dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no harvest dialog to open, so axe can only run over the Apiary desk',
    );
    await expect(page.getByRole('dialog', { name: /harvest/i })).toBeVisible();
  });
});
