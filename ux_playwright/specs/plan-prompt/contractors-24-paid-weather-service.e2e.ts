import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * The paid weather service - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the weather strip's "Go pro?" card, the
 * Today card when a storm or frost alert arrives, and the work-window planner
 * on the Field card.
 *
 * Analysis (Partially supported): the weather strip already shows today's
 * hazards, work-window verdicts and a seeded 7-day outlook with estimate
 * labels, the paid weather source is real ($20, zero lag, no owner-hours, 82%
 * accuracy) and weather advice topics are grounded in engine weather, but
 * there is no source comparison, no subscribe dialog with the fee and
 * freshness window, no work-window planner with reasons, no alert cards naming
 * affected fields and no forecast-versus-observed journal.
 *
 * Results (prompt_results/entity-readiness/contractors/paid-weather-service):
 * partially functional; findings 1 medium, 3 low - heat advice is advisory-only
 * with no work-order gate (PW-01), the 2,000c is a per-read fee while the real
 * subscription is 18,000c/year (PW-02), frost is gated automatically but storm
 * only when referenced (PW-03) and subscribing is standing-neutral (PW-04).
 */
const prompt = loadPrompt('plan-prompt/contractors-24-paid-weather-service.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare the three weather sources on cost, lag and accuracy.', async ({
    page,
  }) => {
    await startFarm(page);
    // The weather strip never mentions the paid service...
    await expect(page.getByLabel('Weather strip')).toBeVisible();
    // ...the sources live two desks away, in the Info source catalog.
    await openOffice(page, 'Info');
    await page.getByRole('dialog', { name: 'Farm office' }).getByRole('tab', { name: 'Sources & plans' }).click();
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Source catalog')).toBeVisible();
    await expect(office.getByText('Paid Weather Service').first()).toBeVisible();
    await expect(office.getByText('Extension Bulletin').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no comparison card on the weather strip and no side-by-side tray - the source table is the only place cost, lag and accuracy meet. The published rows are paid 0.82 accuracy / 2,000c / 0-day lag, bulletin 0.78 free, coffee 0.55 free',
    );
    await expect(
      office.getByRole('region', { name: /Weather sources/ }),
    ).toBeVisible();
  });

  test('The subscription fee, zero lag and three-day freshness are shown before subscribing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    await page.getByRole('dialog', { name: 'Farm office' }).getByRole('tab', { name: 'Sources & plans' }).click();
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Subscription shelf')).toBeVisible();
    test.fail(
      true,
      'gap: the shelf shows price and term only - the zero-day wait, no owner-hours and the three-day freshness window are never presented as one deal before payment. PW-02: the 2,000c is a per-read visit fee; the actual subscription is weather_premium at 18,000c for 365 days, which waives the fee and cuts forecast noise to 0.6',
    );
    // The shelf states the price and the term before payment.
    await expect(office.getByText('$20.00').first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Subscribe' }).first(),
    ).toBeVisible();
    await expect(office.getByText(/useful 3 days|3-day/)).toBeVisible();
  });

  test('A frost or storm alert names the affected fields and a recommended action.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal (turns|alerts)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: weather alerts are generic journal rows - no alert card names the affected fields, recommends a task or links to a planner. Frost already blocks harvest automatically (FROST_RISK) and a referenced storm signal blocks work (LIGHTNING_WINDOW), while heat is advisory only with heatRisk >= 32C (PW-01, PW-03)',
    );
    await expect(page.getByText(/affected fields?/i).first()).toBeVisible();
    await expect(page.getByText(/recommended action/i).first()).toBeVisible();
  });

  test('A stale forecast cannot be used as if it were fresh.', async ({
    page,
  }) => {
    await startFarm(page);
    // Every day is labelled as an estimate or settled, never bare.
    await expect(page.getByLabel('Weather strip').getByText('est.').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no freshness chip and no stale refusal in the UI, even though the signal carries signalExpiry and a stale reference is refused with STALE_ADVICE; reads stay usable only for 3 days',
    );
    await expect(page.getByText(/stale/i).first()).toBeVisible();
  });

  test('The work-window planner explains why a window is green, amber or red.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.getByLabel('Weather strip');
    // Today's verdicts carry a cause word, and the strip is honest about
    // the days it does not publish.
    await expect(
      strip.getByText(/Today only|Work-window verdicts not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only today is published as a verdict - there is no task-by-day planner table with reasons for future days, and the planner must never invent a future verdict the engine does not publish',
    );
    await expect(
      page.getByRole('table', { name: /work window/i }),
    ).toBeVisible();
  });

  test('The journal shows forecast versus observed so reliability can be judged.', async ({
    page,
  }) => {
    await startFarm(page);
    // The strip already separates settled days from estimates.
    await expect(page.getByLabel('Weather strip').getByText('settled').first()).toBeVisible();
    await page.getByRole('tab', { name: /^Journal/ }).click();
    test.fail(
      true,
      'gap: observed weather is displayed today but never stored against the forecast that predicted it, so there is no accuracy journal',
    );
    await expect(page.getByText(/forecast vs observed/i)).toBeVisible();
  });

  test('Free sources remain usable without the subscription.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    await page.getByRole('dialog', { name: 'Farm office' }).getByRole('tab', { name: 'Sources & plans' }).click();
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Source catalog')).toBeVisible();
    // Both free weather sources are published and requestable.
    await expect(office.getByText('Extension Bulletin').first()).toBeVisible();
    await expect(office.getByText('Neighbour Coffee').first()).toBeVisible();
    await expect(office.getByText('Paid Weather Service').first()).toBeVisible();
  });

  test('No raw tool name, task code or JSON appears on the weather strip or planner.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByLabel('Weather strip')).toBeVisible();
    test.fail(
      true,
      'gap: there is no planner, and an unmapped work-window code is printed verbatim as `status - CODE` on the strip',
    );
    await plainLanguage(page);
    await expect(
      page.getByLabel('Weather strip').getByText(/[A-Z][A-Z0-9]+_[A-Z0-9_]+/),
    ).toHaveCount(0);
  });

  test('Every reading carries its unit, and a day with no forecast says so instead of showing zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.getByLabel('Weather strip');
    await expect(strip.getByText(/\d+°\/\d+°/).first()).toBeVisible();
    await expect(strip.getByText(/\d+\.\dmm/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a day with no band reads `band n/p` rather than saying the forecast is not published yet',
    );
    await expect(strip.getByText(/not forecast yet/i).first()).toBeVisible();
  });

  test('The $20 fee, zero lag and three-day freshness are visible in the subscribe dialog before payment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    await page.getByRole('dialog', { name: 'Farm office' }).getByRole('tab', { name: 'Sources & plans' }).click();
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Subscription shelf')).toBeVisible();
    test.fail(
      true,
      'gap: there is no subscribe dialog - the fee is on a shelf card and the lag and freshness window are not stated anywhere',
    );
    await expect(office.getByText('$20.00').first()).toBeVisible();
    await expect(office.getByText(/no wait|zero lag/i)).toBeVisible();
    await expect(office.getByText(/useful 3 days|3-day/)).toBeVisible();
  });

  test('A stale forecast is refused by the planner and offers a one-click renewal.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByLabel('Weather strip')).toBeVisible();
    test.fail(
      true,
      'gap: no planner and no renewal path exist; the freshness state is not even rendered. The engine refuses a stale read with STALE_ADVICE and offers renewal via enablingTool subscribe',
    );
    await expect(page.getByRole('button', { name: /Renew/ })).toBeVisible();
  });

  test('A 360 px render of the planner has no page-wide horizontal overflow, and axe reports no serious or critical violations with the subscribe dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await noOverflow360(page);
    await axeClean(page);
    test.fail(
      true,
      'gap: there is no planner table and no subscribe dialog; the weather strip and the Info shelf were checked as they stand',
    );
    await expect(
      page.getByRole('dialog', { name: /Subscribe/ }),
    ).toBeVisible();
  });
});
