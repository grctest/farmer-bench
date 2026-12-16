import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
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
 *
 * Results (prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer):
 * fully functional technically; findings 0 high, 0 medium, 5 low; F02-2 applies
 * the report after the report day's close, NEW-01 overwrites that day's recorded
 * close and F02-5's notice names neither the crops nor the sale tool.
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
    // Engine authority (stage 3): exactly four fixed reports with their bands.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'manage_markets', args: { action: 'calendar' } },
      ]);
      expect(turn.ok, `the calendar should answer: ${turn.code}`).toBe(true);
      const reports = (
        turn.results[0]?.details as
          | { reports?: readonly { id?: string; day?: number; bandBps?: number }[] }
          | undefined
      )?.reports;
      expect(reports?.length, 'four reports a year').toBe(4);
      const byId = new Map((reports ?? []).map((entry) => [entry.id, entry]));
      expect(byId.get('planting_intentions')?.day).toBe(90);
      expect(byId.get('planting_intentions')?.bandBps).toBe(90);
      expect(byId.get('crop_progress')?.day).toBe(190);
      expect(byId.get('livestock_on_feed')?.day).toBe(210);
      expect(byId.get('supply_demand')?.day).toBe(250);
      expect(byId.get('supply_demand')?.bandBps).toBe(180);
    } finally {
      await stopSession(page.request, sessionId);
    }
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
    // Engine authority (stage 2): a provider session starts with rhythm
    // enabled and the next report known.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_input_market', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const rhythm = (
        turn.results[0]?.details as
          | {
              rhythm?: {
                enabled?: boolean;
                nextReport?: { day?: number; daysUntil?: number };
              };
            }
          | undefined
      )?.rhythm;
      expect(rhythm?.enabled, 'reports are on in an agent session').toBe(true);
      expect(rhythm?.nextReport?.day, 'a next report day is published').toBeGreaterThan(0);
    } finally {
      await stopSession(page.request, sessionId);
    }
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
      'gap: the report notice is a toast-like string in the notices tab, with no result card and no attribution to the player\'s lots; the notice names neither the affected crops nor sell_spot (F02-5), it is applied after the day\'s close (F02-2) and it overwrites the recorded close (NEW-01)',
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
      'gap: there is no calendar, briefing or result card, and the report readout prints engine fields rather than plain report names; the notice is "Scheduled <id> moved prices <bps> bps" (F02-5)',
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
      'gap: no report briefing exists, so close, exposure, band and est.-labelled scenarios are not shown together; no exposure math joins lots or contracts to a report\'s crops anywhere (F02-5)',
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
      'gap: no pre-report sale flow or briefing exists, so no receipt can name a report; realization needs a separate sale because the report posts no cash (F02-5).',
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
