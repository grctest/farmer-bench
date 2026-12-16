import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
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
 * Paid-information-portfolio farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Information desk on the farmstead map
 * with a portfolio table, a band-comparison card, a freshness strip, a
 * forecast scorecard, a trial card, a decision ledger and an empty state;
 * suggestion cards when a feed expires or a band is wide; journal and inbox
 * lines for purchases and scores.
 *
 * Analysis (Partially supported): the Information desk already lists sensors,
 * coverage, subscriptions, advice reads with bands, forecast skill and strip
 * trials, but there is no portfolio table with a band before and after, no
 * freshness strip, no decision ledger, no trial-to-decision link and no
 * value-of-information readout, so the player can see the parts but not what
 * any purchase changed.
 *
 * Results (prompt_results/agent-readiness-v6/paid-information-portfolio-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 1 medium, 1 low
 * (INF-01, INF-02); sensors, subscriptions, advice and strip trials are
 * state-bound, catalog-priced and once-charged, and fidelity really reaches
 * scouting/advice/trial noise, but the information edge has no engine-settled
 * marketing payoff (INF-01) and identical strip trials can be started again
 * (INF-02).
 */
const prompt = loadPrompt('scenario-prompts/110-paid-information-portfolio-farmer.md');

/** The farm office dialog opened on a desk tab. */
async function officeOn(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Purchases post real cash and create one bound asset with an id.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(office.getByText('My sensors', { exact: true })).toBeVisible();
    await expect(office.getByText(/No sensors installed/)).toBeVisible();
    test.fail(
      true,
      'gap: the sensor purchase is a generic form with no receipt: no portfolio row, no asset id and no band change is kept after it posts',
    );
    await expect(office.getByText(/asset id/i)).toBeVisible();
  });

  test('The hidden truth is never displayed; only bands and their labels.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    // The Town board states the rule and follows it: bands, never a draw.
    await expect(office.getByText('Town board', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Tags are published bands, never a hidden draw/),
    ).toBeVisible();
    await expect(
      office.getByText(/published band|The town is quiet today/).first(),
    ).toBeVisible();
  });

  test("An expired feed's advice is marked stale and points at renewal.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(
      office.getByText('Your subscriptions', { exact: true }),
    ).toBeVisible();
    await expect(
      office.getByText(/No subscriptions on record|expires in \d+ days/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no freshness strip with a word and an age; a stale feed is only an age badge, and the renewal notice appears at 14 days rather than beside the stale advice',
    );
    await expect(office.getByText(/stale/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Renew/i }).first(),
    ).toBeVisible();
  });

  test('A duplicate active sensor on the same field is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(office.getByText('My sensors', { exact: true })).toBeVisible();
    // Engine authority (stage 1): a second active soil-moisture probe on the
    // same field is refused DUPLICATE_SENSOR and charges nothing.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const detail = await sessionDetail(page.request, sessionId);
      const field = (
        detail.context as unknown as { fields?: readonly { id: string }[] }
      ).fields?.[0];
      expect(field, 'the farm has a field to cover').toBeDefined();
      const first = await submitTurn(page.request, sessionId, [
        {
          name: 'buy_sensor',
          args: { sensorId: 'soil_moisture_probe', field_id: field?.id },
        },
      ]);
      expect(
        first.ok,
        `the first soil-moisture probe should install: ${first.code}`,
      ).toBe(true);
      const cashAfterFirst =
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      const duplicate = await submitTurn(page.request, sessionId, [
        {
          name: 'buy_sensor',
          args: { sensorId: 'soil_moisture_probe', field_id: field?.id },
        },
      ]);
      expect(
        duplicate.ok,
        'a duplicate active sensor on the same field is refused',
      ).toBe(false);
      expect(duplicate.code).toBe('DUPLICATE_SENSOR');
      expect(
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0,
        'the refusal charges nothing',
      ).toBe(cashAfterFirst);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: a duplicate is only a raw tool code in the generic purchase form - the field card never shows it, and no existing row is highlighted',
    );
    await expect(office.getByText(/already own|active .*sensor/i)).toBeVisible();
  });

  test('Information costs reconcile with NAV at the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Money');
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: nothing reconciles information spend to NAV - there is no information-spend line on the desk or in the NAV panel',
    );
    await expect(office.getByText(/information spend/i)).toBeVisible();
  });

  test('A value-of-information readout appears only if the engine publishes it, otherwise "unavailable".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: get_value_of_information exists engine-side but no component reads it, so the desk shows neither a value nor an "unavailable" line (INF-01: fidelity has no engine-settled payoff and the trial recommendation is a dead-end readout)',
    );
    await expect(office.getByText(/value of information/i)).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('A trial cannot be replayed for a second, different conclusion.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(
      office.getByText('Strip-trial results', { exact: true }),
    ).toBeVisible();
    await expect(office.getByText(/No strip trials running/)).toBeVisible();
    test.fail(
      true,
      'gap: the trial table shows no once-only guard - there is no "cannot be replayed" statement and no settled conclusion kept per trial; INF-02: run_strip_trial has no duplicate guard, so the same field/crop/variety pair can be bought again as a fresh draw',
    );
    await expect(office.getByText(/cannot be replayed|one conclusion/i)).toBeVisible();
  });

  test('No tool name, JSON or feed id on the desk; the asset reads "Soil moisture sensor - Field A".', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Info');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no portfolio row naming an asset in words - rows print raw ids in monospace, never "Soil moisture sensor - Field A"',
    );
    await expect(page.getByText(/Soil moisture sensor - Field A/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: cost in dollars, moisture %, $/bu and days, with the forecast value clamped to its range and the term defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    // The Town board labels each reliability figure as a published band.
    await expect(
      office.getByText(/published band|reliability not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the forecast value is a plain number input with no plausible range, unit or horizon select, and the subscription term has no default',
    );
    await expect(
      office.getByRole('spinbutton', { name: /value/i }),
    ).toHaveAttribute('max', /\d+/);
  });

  test('The deal is visible before commitment: cost, coverage, estimated narrowing, expiry and the decision it informs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(office.getByText('Quick actions', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the purchase preview is the generic action form - no coverage line, no estimated narrowing, no expiry and no decision it could inform',
    );
    await expect(office.getByText(/estimated narrowing/i)).toBeVisible();
  });

  test('The purchase ends in-dialog with the asset row and band change, and value of information shows "unavailable" when the engine cannot price it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Info');
    await expect(office.getByText('My sensors', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the purchase ends in the generic receipt - no asset row with band before/after, no "Link to a decision", and no value-of-information line to mark unavailable',
    );
    await expect(
      office.getByRole('button', { name: /Link to a decision/i }),
    ).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that a duplicate sensor is refused at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Info');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the duplicate-sensor refusal is not surfaced at the field, and the Information desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/duplicate sensor/i)).toBeVisible();
  });
});
