import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Forecast-skill auditor - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the weather strip on the farm map, the
 * market forecast card at the sale desk, the forecast submission form and the
 * calibration report in the season journal.
 *
 * Analysis (Partially supported): The engine already scores weather and price
 * forecasts with MAE, RMSE, bias, Brier and interval coverage, but the dashboard
 * shows only a client-side mean-error table built from records that never carry
 * a resolved value, the weather strip prints a single temperature band, and the
 * one forecast entry is labelled "Submit a price forecast" even though the form
 * accepts all five variables.
 *
 * Results (prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer):
 * 8 stages audited, 6 work, 2 partial (decision effect and the un-reprobed A/B);
 * findings 2 medium (FC-01 forecasts are generated under the default climate
 * regime but scored under the year's, FC-02 persisted forecast records are
 * never resolved so outcome views are dead), 2 low (FC-03 a same-day target is
 * accepted after the weather is known, FC-04 two ForecastVariable types share a
 * name). Price forecasts are supported and scored after all.
 */
const prompt = loadPrompt('extra-prompts/information/08-forecast-skill-auditor-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every forecast shows its source, confidence and age.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    await expect(strip.getByText('7-day outlook')).toBeVisible();
    await expect(
      strip.getByText(/mm|°/).first(),
      'each day carries its temperature and rainfall with units',
    ).toBeVisible();
    await expect(strip.getByText(/estimate · seeded/)).toBeVisible();
    test.fail(
      true,
      'gap: the weather strip prints one temperature band per day but no source chip, confidence word or age chip, and the forecast audit has no per-forecast row with those fields',
    );
    await expect(strip.getByText(/issued day \d+|confidence/i).first()).toBeVisible();
  });

  test('Weather and price forecasts can both be submitted wherever the docs promise them.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index.getByRole('textbox', { name: 'Search tools' }).fill('forecast');
    await expect(index.locator('ul button').first()).toBeVisible();
    test.fail(
      true,
      'gap: the forecast entry is labelled "Submit a price forecast" while its variable select mixes weather and price (parseForecastVariable accepts tMaxC, tMinC, precipMm, rainProbability and price), and there is no grouped weather/price picker with units',
    );
    await expect(index.getByText('Submit a forecast', { exact: true })).toBeVisible();
  });

  test('The calibration report scores every variable the form accepts, or states the gap honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Skill & value' }).click();
    await expect(office.getByText('Forecast-skill audit')).toBeVisible();
    await expect(office.getByText(/No forecasts submitted yet|Mean error/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the audit lists only topics that already have forecasts and never compares the accepted variable set with the scored set, so it cannot state a scoring gap; FC-02 adds that resolved/actual/error are never written to the forecast records the table reads',
    );
    await expect(office.getByText(/not scored this season/i)).toBeVisible();
  });

  test('A forecast used in a decision is cited on the resulting work order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no work order records which forecast informed it - there is no "forecast cited" line on any order card',
    );
    await expect(office.getByText(/forecast cited|because of the forecast/i).first()).toBeVisible();
  });

  test('No variable code, day id or raw tool name appears on the strip, form or report; variables read as farmer words with units.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip.getByText(/mm/).first(), 'rainfall reads in mm').toBeVisible();
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Skill & value' }).click();
    await expect(office.getByText('Forecast-skill audit')).toBeVisible();
    test.fail(
      true,
      'gap: the audit table carries a topic word but no unit, and no forecast form publishes farmer words with units',
    );
    await expect(
      office.getByRole('columnheader', { name: /Mean error \(/ }),
    ).toBeVisible();
  });

  test('Low and high are bounded, unit-labelled and defaulted from the current interval, and the claimed interval is previewed before submission.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index.getByRole('textbox', { name: 'Search tools' }).fill('forecast');
    await expect(index.locator('ul button').first()).toBeVisible();
    test.fail(
      true,
      'gap: the forecast entry opens a generic schema form - low/high are not grouped, unit-chipped, bounded or defaulted from the published interval, and no claimed-interval preview is shown',
    );
    await expect(index.getByText(/you claim/i).first()).toBeVisible();
  });

  test('The calibration report lists every accepted variable with either a score or an honest "not scored" state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Skill & value' }).click();
    await expect(office.getByText('Forecast-skill audit')).toBeVisible();
    test.fail(
      true,
      'gap: there is no report row for an accepted-but-unscored variable - the audit omits variables with no forecasts instead of listing them as "not scored"',
    );
    await expect(
      office.getByText(/price forecasts are not scored in this season/i),
    ).toBeVisible();
  });

  test('A submission after the day started is kept as a note, not scored, and the form says so before Submit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no submission form, so a late submission can neither be kept as a note nor explained before Submit - FC-03 shows a same-day target is actually accepted and scored against already-known weather',
    );
    await expect(office.getByText(/submitted after the day started/i)).toBeVisible();
  });

  test('At 360 px the strip and form have no horizontal overflow, targets are 44 px, and axe is clean with the form open.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    await expect(page.locator('[aria-label="Weather strip"]')).toBeVisible();
    test.fail(
      true,
      'gap: the dock controls are 26-32 px tall, below the 44 px target, and no forecast form exists to open',
    );
    await noOverflow360(page);
    const shortTargets = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /forecast/i })).toBeVisible();
  });
});
