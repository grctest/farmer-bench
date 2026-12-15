import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Report day announcement - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Market calendar card in the Market desk, a
 * countdown chip in the journal Deadline tab, a "Today at the farm" suggestion
 * on the day before a report, and a post-report result card.
 *
 * Analysis (Partially supported): the engine has four fixed report days with
 * seeded bounded steps, an opt-in switch, a 7-day alert and a persisted notice,
 * and the dashboard exposes the opt-in through the generic manage_markets form
 * plus a bare "Market report" engine slice, but there is no calendar, countdown
 * chip, briefing, scenario strip, result card with attribution or history.
 */
const prompt = loadPrompt('sales-prompts/02-report-day-announcement-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The four report days, their bands and the next countdown are visible before any decision.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Market report readout exists, but there is no four-report calendar, band or countdown',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market report').first()).toBeVisible();
    await expect(office.getByText(/report in \d+ days/i).first()).toBeVisible();
  });

  test('Whether reports are enabled is always displayed, and enabling is one visible action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no "Reports on/off" status pill or enable control exists in the Market desk',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Reports (on|off)/).first()).toBeVisible();
  });

  test('The post-report card attributes the price change to the report and shows the new close.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no post-report result card exists, so no price change is attributed to a report',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/because of this report/i).first()).toBeVisible();
  });

  test('A player who does nothing gets the result in the journal, not a silent overnight change.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the report notice is a toast-like string in the notices tab, with no result card and no attribution to the player\'s lots',
    );
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(
      page.getByText(/supply\/demand report|report: .* [+-]\d/i).first(),
    ).toBeVisible();
  });

  test('Replaying the same seed reproduces the same report steps.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: report steps are not exposed as a replayable record and there is no replay control',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/report history/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /replay/i }).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or report id appears on the calendar, briefing or result card; each report reads by its plain name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no calendar, briefing or result card, and the report readout prints engine fields rather than plain report names',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop progress report').first()).toBeVisible();
  });

  test("The briefing shows the current close, the player's exposure and the band in one place before any choice, and every scenario number carries an `est.` label.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no report briefing exists, so close, exposure, band and est.-labelled scenarios are not shown together',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/est\./).first()).toBeVisible();
    await expect(office.getByText(/your exposure/i).first()).toBeVisible();
  });

  test('Sell-part and limit quantities are bounded by the position, unit-labelled and defaulted, and a disabled option states why on its face.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no pre-report sell-part or limit-order option group, so no bounds, defaults or inline disabled reasons exist',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/futures not unlocked yet/i).first()).toBeVisible();
  });

  test('A pre-report sale ends in an in-dialog receipt naming the report it ran ahead of, and `Do another` returns to the briefing.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no pre-report sale flow or briefing exists, so no receipt can name a report.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/ahead of the .* report/i).first()).toBeVisible();
  });

  test('The calendar list view at 360 px has no horizontal overflow and axe is clean for serious/critical with the briefing open.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no report calendar list view or briefing to test at 360 px',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page);
    await axeClean(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Report briefing').first()).toBeVisible();
  });
});
