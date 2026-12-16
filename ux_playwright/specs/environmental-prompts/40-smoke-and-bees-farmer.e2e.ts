import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Smoke-and-bees farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip Smoke card, Apiary desk
 * hive cards, the work-window strip and the honey lot list. Journal alerts
 * when smoke arrives and when the window reopens.
 *
 * Analysis (Partially supported): the engine seeds a daily smoke index, closes
 * work windows at 55 and curtails forage above 35, accumulates honey taint that
 * lowers the grade, and the Weather strip now shows the index plus a
 * "closed - smoke" cause while the Apiary desk shows taint and the smoke input,
 * but there is no smoke card with a scale or forecast, no hive-level smoke
 * state, no lot taint status, no wildfire link and no harvest-window preview.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/smoke-and-bees-farmer):
 * verdict PARTIAL; findings 0 high, 2 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/40-smoke-and-bees-farmer.md');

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
  test('Smoke days appear with an index, a restriction level and a forecast range.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    await expect(weather.getByText('7-day outlook')).toBeVisible();
    const index = weather.getByText(/smoke index \d+/);
    test.fail(
      (await index.count()) === 0,
      'gap: no smoke index is published for this run, so no restriction level or smoke forecast range can be read',
    );
    await expect(index.first()).toBeVisible();
    test.fail(
      true,
      'gap: the smoke chip is a bare index number with no restriction level in words and no per-day smoke forecast range - F40-04 also reads the raw cached index rather than the event-adjusted one the work-window readout uses',
    );
    await expect(weather.getByText(/smoke (restricted|closed)/i)).toBeVisible();
  });

  test('Restricted days are distinguished from open days with the deciding factor.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    const outdoor = weather.getByText(/outdoor:/);
    test.fail(
      (await outdoor.count()) === 0,
      'gap: the work-window verdicts are not published for this run; the strip only says they are missing',
    );
    await expect(outdoor).toBeVisible();
    test.fail(
      true,
      'gap: the window row prints "closed - smoke" but never the magnitude (the index value) that decided it, and the 35 marginal band is not distinguished from the 55 closure - results stage 2 has exactly those thresholds, while F40-04 lets the apiary read a lower cached index than the assessed one',
    );
    await expect(weather.getByText(/smoke \d+/)).toBeVisible();
  });

  test('Smoke visibly reduces forage or flight where the engine applies it.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Forage');
    await expect(apiary.getByText('Weather inputs today')).toBeVisible();
    test.fail(
      true,
      'gap: the forage index folds smoke into one percentage with no before/after or smoke-attributed reduction, so the effect cannot be seen; results stage 3 confirms smoke does cut hive honey and contract fees (smokeForageFactor falls to 0 at index 100), but F40-02 leaves the in-field pollination path without smoke or drought',
    );
    await expect(apiary.getByText(/smoke.*forage/i)).toBeVisible();
  });

  test('Honey taint is shown where published and honestly unavailable where not.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: taint is only a hive fact line (`Smoke taint N%` · `Taint grade`) and no honey lot list carries a taint status or an honest "unavailable" state; a fresh apiary has no hive at all, and F40-01 accrues taint per tick (four times a day) so one smoky day already drops grade A to B',
    );
    await expect(apiary.getByText(/Smoke taint|Taint grade/).first()).toBeVisible();
    await expect(
      apiary.getByText(/taint.*unavailable|unavailable.*taint/i).first(),
    ).toBeVisible();
  });

  test('Wildfire events connect to the apiary through the smoke card.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    test.fail(
      true,
      'gap: the smoke chip carries no wildfire event, location or affected-hive link; there is no wildfire card in Guided Farm - results stage 5 confirms wildfire_smoke does raise the work index to 80 and reaches the apiary, but F40-04 lets the apiary lag the event until the next night cache',
    );
    await expect(weather.getByText(/wildfire/i)).toBeVisible();
  });

  test('The season recap accounts for smoke days and honey outcomes.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no smoke-day tally or honey-outcome rows for the apiary; results stage 7 finds the chain live and consequential, but F40-01 overstates the cost of a smoky day and F40-02 splits the pollination authority',
    );
    await expect(recap.getByText(/smoke days?.*(honey|apiary)/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on a player surface; the harvest dialog shows the window, taint risk and grade preview before commitment and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the hive card prints the raw colonyId in monospace, and the harvest dialog has no smoke window, taint risk, grade preview or receipt; F40-01 makes the taint rate unit-ambiguous and F40-05 leaves the smoke index out of the apiary readout',
    );
    await expect(apiary.getByText(/taint risk/i)).toBeVisible();
  });

  test('The smoke index, forecast band and taint percentage each carry a unit or scale, an estimate label where projected, and "unavailable" where unpublished - never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    test.fail(
      true,
      'gap: the smoke chip prints a bare index with no scale or level word, and no smoke forecast band or taint percentage is published as an estimate - F40-05 keeps smokeIndex and the work-window restriction out of the apiary readout, and F40-01 feeds ticks where days are named',
    );
    await expect(
      weather.getByText(/smoke index \d+.*(scale|low|moderate|high)/i),
    ).toBeVisible();
  });

  test('Harvesting during a restricted day cannot happen by default; it needs an explicit acknowledgement with the risk in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no harvest form reads the smoke window, so there is no default block and no "Harvest anyway" acknowledgement with the risk in words; results stage 2 has the work-window gate live for field work, but F40-05 shows the apiary readout never carries the restriction',
    );
    await expect(apiary.getByText(/harvest anyway/i)).toBeVisible();
  });

  test('The smoke card and harvest dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await noOverflow360(page);
    await axeClean(page);
    test.fail(
      true,
      'gap: there is no harvest dialog with a smoke readout to measure; only the farm view could be checked',
    );
    await expect(page.getByRole('dialog', { name: /harvest/i })).toBeVisible();
  });

  test('A test names the behaviour: a restricted day holds outdoor orders with a reason, and a harvest receipt reports grade and taint status.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no order is held for smoke with a visible reason, and no harvest receipt reports grade or taint status; F40-03 also leaves the smoke-taint alert without an enabling tool, so the remedy is undiscoverable',
    );
    await expect(apiary.getByText(/held: smoke/i)).toBeVisible();
  });
});
