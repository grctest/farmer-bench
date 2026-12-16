import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Drought-heat-at-bloom farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip Heat dome card, Apiary
 * desk hive cards, the bloom heat row on the field card, the pollination
 * contract card and the harvest dialog. Journal alerts at each hot day and
 * when the dome arms or breaks, plus a suggestion card when a hive sits beside
 * a crop at heat risk.
 *
 * Analysis (Partially supported): the Weather strip already publishes the
 * climate regime, the heat-dome arming counter and the heat-spike probability,
 * and the apiary hive index folds drought and smoke into its forage value, but
 * the Apiary desk has no regime banner, no per-crop bloom-heat row, no contract
 * heat risk, no harvest dialog and no season chart, and the drought gauge lives
 * only on the water desk.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer):
 * verdict PARTIAL; findings 1 high, 3 medium, 1 low.
 */
const prompt = loadPrompt('environmental-prompts/34-drought-heat-at-bloom-farmer.md');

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
  test('The regime is visible with drought severity before hives are committed.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    const regime = weather.getByText(/regime /);
    test.fail(
      (await regime.count()) === 0,
      'gap: the Weather strip has no regime chip for this run, and no drought severity gauge anywhere near the hive commitment',
    );
    await expect(regime.first()).toBeVisible();
    const apiary = await openApiary(page);
    test.fail(
      true,
      'gap: the drought gauge lives only on the water desk; the Apiary desk has no regime banner pairing the regime with drought severity before hives are committed, and F34-02 makes the apiary tick use a hardcoded 0.8/0.6 severity ladder while the reads use droughtSeverityForState',
    );
    await expect(apiary.getByText(/drought/i)).toBeVisible();
  });

  test('The heat dome shows its hot-day counter and forecast uncertainty.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    await expect(weather.getByText('7-day outlook')).toBeVisible();
    await expect(weather.getByText('estimate · seeded')).toBeVisible();
    const counter = weather.getByText(/hot streak \d+\/\d+/);
    test.fail(
      (await counter.count()) === 0,
      'gap: the heat-dome counter is not published for this run; the strip only lists "Not published: heat-dome arming" instead of a hot-day count against the threshold - the live dome arms on a 5-day streak at 32 °C while the declared trigger is 35 °C (F34-04)',
    );
    await expect(counter).toBeVisible();
  });

  test('A dry regime visibly reduces nectar, with the desiccation floor explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Forage');
    await expect(apiary.getByText('Engine forage index')).toBeVisible();
    await expect(
      apiary.getByText(/Per-gate breakdowns are not published\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the forage index is a single percentage with no drought factor, desiccation floor value or explanation of the lowest flow; results stage 3 confirms drought does cut honey (desiccation is max(0, 1 - 1.25 * severity)) but no surface shows the term, and F34-02 splits the severity between the tick and the reads',
    );
    await expect(
      apiary.getByText(/desiccation floor|lowest flow/i),
    ).toBeVisible();
  });

  test('Each flowering crop shows its heat threshold and whether heat kill occurred.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    await expect(fields.getByText('Field environment')).toBeVisible();
    test.fail(
      true,
      'gap: no bloom heat row exists on the field card; no crop heat threshold or blasted/at-risk/safe result is rendered - results stage 4 has per-crop rules (corn 32 °C for 1 hot day, sorghum 38 °C, sunflower 36 °C) but only a crop-side alert reaches the player',
    );
    await expect(fields.getByText(/heat (threshold|kill)/i).first()).toBeVisible();
  });

  test('Heat-scaled pollination appears on contracts only where the engine publishes it; otherwise an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    // Results stage 5: settlement is weather-sensitive (rain, wind, drought)
    // but heat is not priced (F34-01), so the honest unavailable wording is
    // the supported part of this criterion.
    await expect(
      apiary.getByText(
        /Weather risk stays unavailable until the engine publishes a factor\./,
      ),
    ).toBeVisible();
    await expect(apiary.getByText(/weather risk \d+%/i)).toHaveCount(0);
  });

  test('Harvest reflects drought-depressed nectar.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: the harvest action has no drought-depressed honey estimate; the apiary only publishes a total honey weight, and results stage 6 finds drought lowers stores before harvest while the harvest itself never reads drought (F34-01 leaves heat out of grade entirely)',
    );
    await expect(apiary.getByText(/drought-depressed/i)).toBeVisible();
  });

  test('Hive, site, feed amount, frames and regime are bounded controls with units; the dome counter is text, not an input.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    await expect(
      page.getByRole('spinbutton', { name: /hot day|heat dome/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: no hive, site, feed amount or frames control is bounded with units on the apiary; only the raw weather inputs are published, and F34-03 notes the regime cannot be selected at all (get_climate is read-only)',
    );
    await expect(page.getByLabel(/feed amount/i)).toBeVisible();
  });

  test("The bloom heat row shows each crop's threshold and result, with a reason on below-threshold days.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no bloom heat row exists; nothing shows a crop threshold, a blasted/spared result or a "below threshold - no heat kill" reason, and F34-05 adds that the apiary has no heat alert at all',
    );
    await expect(fields.getByText(/below threshold/i)).toBeVisible();
  });

  test('The hedge preview shows the desiccation estimate, contract risk and cost before commitment, and receipts keep the settled values.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no hedge preview combining a desiccation estimate, contract risk and cost, and no settled receipt to compare it with; results stage 7 finds a hedging reward not proven because the severity ladder (F34-02) and the missing ET0 uplift (F34-03) misprice the hedge',
    );
    await expect(apiary.getByText(/hedge/i)).toBeVisible();
  });

  test('At 360 px the banner, dome card and hive cards have no horizontal overflow, with 44 px action targets.', async ({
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
      'gap: the shared button height is 32 px (h-8), below the 44 px target the prompt promises for Feed, Move and Harvest',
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
