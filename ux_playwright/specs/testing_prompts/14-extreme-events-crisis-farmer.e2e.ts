import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Extreme-events / compound-disaster crisis farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip (event banner, work-window
 * flags), the Alerts inbox (notices), the Incident desk (open incidents,
 * playbook steps, deadlines), the Claims wizard, and the season summary's
 * event-response grade.
 *
 * Analysis (Partially supported): the Weather strip publishes today's hazards
 * and work windows with cause words, the Disaster desk gives an honest
 * recovery ledger, acre-cap meter, document checklist and notice deadline, and
 * the Security desk incident card carries deadlines, loss per day, escalation
 * and playbook buttons; but an active event is only an alert row with a name
 * and severity, the aid and crop-loss paths exist only as manual tools, wind
 * and heat are not attributed on the work-window chips, and the damage receipt
 * and response grade are explicitly unpublished.
 *
 * Results (prompt_results/testing-readiness/extreme-events-crisis-farmer):
 * partially functional; findings 0 critical, 1 high, 6 medium, 4 low - E-01
 * compound campaigns never expire and re-fire every year (high); E-02 response
 * quality never persisted or scored, E-03 event loss can exceed exposure, E-04
 * heat-dome band double-counts flowering heat, E-05 the 45-day aid lag is
 * clamped to day 365, E-06 two difficulty authorities, E-07 weak incident
 * invariant (medium); E-08 expiry boundary drift, E-09 heat-dome threshold doc
 * mismatch, E-10 duplicate event authorities, E-11 scenario label drift (low).
 */
const prompt = loadPrompt('testing_prompts/14-extreme-events-crisis-farmer.md');

/** The farm office on one desk. */
async function office(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every event notice arrives while at least one action is still possible.', async ({
    page,
  }) => {
    await startFarm(page);
    // The weather surface names today's hazards and the work-window verdicts.
    await expect(page.getByText(/spray:|harvest:|outdoor:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: an active event is one alert row with a name and severity (observe-views.ts:4928-4934; journal-panel.tsx:487-541) - no magnitude band, exposed fields or time-to-act is shown, so the notice cannot promise an action is still possible',
    );
    await expect(
      page.getByText(/act before .*\(\d+ ?h\)/i).first(),
    ).toBeVisible();
    await expect(page.getByText(/strong|moderate|severe/i).first()).toBeVisible();
  });

  test('Work windows state which flag blocks which operation.', async ({
    page,
  }) => {
    await startFarm(page);
    // Spray, harvest and outdoor verdicts are published with cause words.
    await expect(page.getByText(/spray:/i).first()).toBeVisible();
    await expect(page.getByText(/harvest:/i).first()).toBeVisible();
    await expect(page.getByText(/outdoor:/i).first()).toBeVisible();
    await expect(
      page.getByText(/Today only - the engine publishes no future-day verdict/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: WINDOW_CAUSE names trafficability, smoke and lightning only (weather-strip.tsx:22-27); a wind or heat block falls through to the raw "status - code", and no next open window is offered (weather-strip.tsx:155-158)',
    );
    await expect(page.getByText(/next window/i).first()).toBeVisible();
    await expect(page.getByText(/blocked by (wind|heat)/i).first()).toBeVisible();
  });

  test('An incident charges one unmitigated loss per missed deadline, not more.', async ({
    page,
  }) => {
    await startFarm(page);
    const security = await office(page, 'Security');
    // The incident card publishes its loss accounting.
    await expect(security.getByText('Incidents').first()).toBeVisible();
    await expect(security.getByText(/loss/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: E-07 (Medium) - the incident invariant checks only id/kind/openedDay/actions-cap/lossPosted; deadline keys are year-less and can exceed day 365, so "one unmitigated loss per deadline" is not provable from the card',
    );
    await expect(security.getByText(/once per deadline/i).first()).toBeVisible();
  });

  test('A crop-loss report inside 72 hours is accepted, and outside it is refused with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    await expect(disaster.getByText(/aid/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: report_crop_loss is a manual-only tool (registry/insurance.ts:419) with no Guided Farm surface, no 72-hour countdown and no acceptance/refusal card',
    );
    await expect(disaster.getByText(/72 hours/i).first()).toBeVisible();
    await expect(disaster.getByText(/window closed/i).first()).toBeVisible();
  });

  test('The aid checklist shows notice day, documents, acre cap and receivable date.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    // Filed acres against the cap, documents and the notice deadline exist.
    await expect(disaster.getByText(/cap/i).first()).toBeVisible();
    await expect(
      disaster.getByRole('list', { name: 'Aid documents' }),
    ).toBeVisible();
    await expect(disaster.getByText(/Notice deadline in \d+ day/)).toBeVisible();
    test.fail(
      true,
      'gap: E-05 (Medium) - the receivable date is not in DisasterEventView (protocol.ts:2257-2279) and the 45-day lag is clamped to day 365 (disaster-aid.ts:525), so a late-year claim is paid early while still reporting lagDays: 45',
    );
    await expect(disaster.getByText(/receivable/i).first()).toBeVisible();
  });

  test('A damage factor is applied once and the receipt says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    // The desk is honest that the receipt is not projected.
    await expect(disaster.getByText('Not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: E-03 (Medium) eventLossCents can reach 2x exposure and E-04 (Medium) the heat-dome band multiplies the generic flowering-heat loss; the damage receipt is explicitly not projected (disaster-recovery-view.ts:285-292)',
    );
    await expect(disaster.getByText(/counted once/i).first()).toBeVisible();
  });

  test('The response grade feeds the score and is shown against an ignore baseline.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    // A per-incident response score exists on the desk.
    await expect(disaster.getByText(/score/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: E-02 (Medium) scoreEventResponse is returned in one tool envelope and never persisted or fed into conduct/score, and no ignore-everything baseline is shown',
    );
    await expect(disaster.getByText(/vs ignore/i).first()).toBeVisible();
  });

  test('An unwinnable configuration is reported as a finding, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    await expect(disaster.getByText(/aid/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no surface reports an unwinnable configuration - survival cannot be assessed without running the season, and no finding is raised for losses exceeding any mitigation',
    );
    await expect(disaster.getByText(/unwinnable/i).first()).toBeVisible();
  });

  test('The event banner, incident card and claims wizard show no raw tool name, JSON or field id; magnitudes are labelled ranges and deadlines are in hours and a phase.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: incident ids, action ids and document names are monospace (disaster-desk.tsx:120,132,186,210-211), the magnitude is a bare severity, and deadlines are shown in days only (journal-panel.tsx:584-596)',
    );
    await expect(disaster.getByText(/\d+ ?h\b/).first()).toBeVisible();
    await expect(disaster.getByText(/evening|midday|morning/i).first()).toBeVisible();
  });

  test('A playbook step and a claim show their cost, cap and expected outcome before confirmation, and every number carries a unit and a bound.', async ({
    page,
  }) => {
    await startFarm(page);
    const security = await office(page, 'Security');
    await expect(security.getByText('Incidents').first()).toBeVisible();
    await expect(security.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the playbook buttons open the generic action dialog with a cost in the label (security-desk.tsx:254-275) - there is no before-confirm block with cost, crew hours and expected protection beside the loss it avoids, and no expected indemnity for a claim',
    );
    await expect(security.getByText(/crew hours/i).first()).toBeVisible();
    await expect(security.getByText(/expected protection/i).first()).toBeVisible();
  });

  test('Each response ends in an in-dialog receipt that says what was avoided or charged and offers the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const security = await office(page, 'Security');
    await expect(security.getByText('Incidents').first()).toBeVisible();
    test.fail(
      true,
      'gap: an incident response has no receipt stating what was avoided or charged with a next action - the actionsTaken and remainingActions are one comma-joined line (disaster-desk.tsx:210-211)',
    );
    await expect(security.getByText(/avoided|charged/i).first()).toBeVisible();
    await expect(security.getByText(/next action/i).first()).toBeVisible();
  });

  test('A test names the behaviour: a missed deadline charges one unmitigated loss, and a claim outside 72 hours is refused with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const security = await office(page, 'Security');
    await expect(security.getByText('Incidents').first()).toBeVisible();
    test.fail(
      true,
      'gap: E-07 (Medium) leaves the deadline keys year-less, so the once-per-deadline charge is not provable on the card, and no Guided Farm claim surface exists to refuse a report outside its 72-hour window with the reason',
    );
    await expect(security.getByText(/one unmitigated loss/i)).toBeVisible();
    await expect(security.getByText(/outside 72 hours/i)).toBeVisible();
  });

  test('At 360 px the incident checklist and claims wizard have no horizontal overflow, and axe reports no serious or critical violations with them open.', async ({
    page,
  }) => {
    await startFarm(page);
    const disaster = await office(page, 'Disaster');
    await noOverflow360(page, { dialog: true });
    await expect(disaster).toBeVisible();
    test.fail(
      true,
      'gap: there is no claims wizard and no incident checklist to open, and the desk is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      disaster.getByRole('region', { name: /incident/i }).first(),
    ).toBeVisible();
  });
});
