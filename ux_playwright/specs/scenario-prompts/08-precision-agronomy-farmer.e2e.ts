import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Precision-agronomy / data-driven crop farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Precision desk with Knowledge, Zones,
 * Imagery, Trials and Interventions tabs; the farm board with a zone overlay;
 * suggestion cards; journal lines and inbox results.
 *
 * Analysis (Partially supported): information is already a first-class desk
 * (sensors, coverage, subscription shelf, advice inbox, forecast skill and
 * strip trials), and the spatial projection is deep (zone table, grid layers,
 * per-zone water factors), but there is no Precision desk, no freshness state
 * on every source, no imagery or prescription preview, no per-zone rate plan,
 * and no season reconciliation that separates information spend from harvest
 * revenue.
 *
 * Results (prompt_results/agent-readiness-v6/precision-agronomy-farmer):
 * partially functional; findings 0 critical, 2 high, 1 medium, 0 low - the
 * information loop is real, but F08-01 means a 1-year strip trial can never
 * reach a variety decision, PA-03 grants unverified VRI multipliers up to 1.5
 * and F08-02 keeps sensor noise advisory with no priced information value.
 */
const prompt = loadPrompt('scenario-prompts/08-precision-agronomy-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every information source shows its age and a freshness state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Sensors and the advice inbox are real cards with last-read data.
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('My sensors', { exact: true })).toBeVisible();
    await office.getByRole('tab', { name: 'Inbox', exact: true }).click();
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: freshness is ad hoc - sensors show last read and life left, subscriptions warn at 14 days and advice rows carry age, but trials and imagery have no age state and no unified Fresh/Aging/Stale chip with the decision it enables',
    );
    await expect(office.getByText(/days old|freshness/i)).toBeVisible();
  });

  test('The no-management-zones refusal names the soil test and the precision-grid sampling mode.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the refusal is an engine message - the sampling mode is a raw engine argument with no curated choices and no surface names the soil test and precision-grid mode together',
    );
    await expect(office.getByText(/precision grid/i)).toBeVisible();
  });

  test('A prescription lists per-zone rate changes and the source reading date before it is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no imagery surface exists - apply_imagery_prescription is a specialist form and the per-zone rate chips have no renderer, so no preview lists the changes or the reading date',
    );
    await expect(office.getByText(/per-zone|zone rate/i)).toBeVisible();
  });

  test('A strip trial shows varieties, replicates, years elapsed and a confidence interval - or an explicit no-estimate-yet state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Skill & value' }).click();
    await expect(
      office.getByText('Reports, forecasts & trials', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: strip trials are one table row each with no varieties, years elapsed or plain-language interval, and no explicit "no estimate yet" state with its reason; F08-01 shows a 1-year trial is graded low confidence and can never reach a decision',
    );
    await expect(office.getByText(/no estimate yet/i)).toBeVisible();
  });

  test('Sensor and subscription cards show cost, owner hours, expiry and latency.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('My sensors', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the subscription shelf shows cost, term, noise and coverage, but buy_sensor has no guided verb and no card states owner hours, expiry and latency together; F08-02 keeps the noise reduction advisory because no settlement consumes sensor accuracy',
    );
    await expect(office.getByText(/latency/i)).toBeVisible();
  });

  test('Beneficial and wildlife control show a live effect, and a label or re-entry rejection is non-destructive with a retry path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: label and re-entry checks are engine-side and never displayed before confirm - a rejection appears after submit and the dialog does not keep the form open with the reason',
    );
    await expect(office.getByText(/re-entry/i)).toBeVisible();
  });

  test('The season reconciliation shows information spend and harvest revenue without claiming ROI.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no information-spend versus harvest-revenue card - the recap money rows are farm-wide and no attribution statement exists',
    );
    await expect(office.getByText(/information spend/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Precision desk; fields, zones and sources are pickers labelled by crop, zone and date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no Precision desk, and fields, zones and sources are not pickers labelled by crop, zone and date',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/zone/i).first()).toBeVisible();
  });

  test('Every number (ppm, %, bu/ac, $/ac, replicates, years, days of age) is bounded, unit-labelled and defaulted where safe; a confidence interval is always rendered as a range, never a point.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no trial or zone readout renders a confidence interval as a range with units - the interval is a table cell at best; PA-03 accepts unverified VRI multipliers up to 1.5, so the same water volume can irrigate 50% harder',
    );
    await expect(office.getByText(/confidence interval/i)).toBeVisible();
  });

  test('The trial and prescription dialogs show the deal - cost, hours, duration, per-zone rates, source age - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Skill & value' }).click();
    await expect(
      office.getByText('Reports, forecasts & trials', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no trial or prescription dialog with the deal before confirm, and both end in the generic action receipt',
    );
    await expect(office.getByText(/source age/i)).toBeVisible();
  });

  test('With the prescription dialog open: axe is clean for serious/critical violations, the zone map has a keyboard-reachable table alternative, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no prescription dialog (it needs a soil test and zones) and the zone board has no map view, only a table',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /prescription/i })).toBeVisible();
  });

  test('A test names the honesty rule: a 1-year trial shows "no estimate yet", and a stale reading warns before a prescription is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: neither the 1-year no-estimate state nor a stale-reading warning before prescription application is rendered; F08-01 grades a 1-year trial low-confidence with no decision instead of an explicit no-estimate-yet card',
    );
    await expect(office.getByText(/no estimate yet/i)).toBeVisible();
    await expect(office.getByText(/stale/i)).toBeVisible();
  });
});
