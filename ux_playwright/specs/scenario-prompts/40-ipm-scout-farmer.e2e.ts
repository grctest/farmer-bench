import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * IPM threshold-scout farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk on the farmstead map; a field
 * pest card with pressure band, threshold line and scouting age; a scouting
 * walk sheet; a threshold detail drawer; a spray decision dialog; a resistance
 * strip per field and product; a beneficials release card; a mechanical weed
 * card; a season comparison card; suggestion cards and journal/inbox lines.
 *
 * Analysis (Partially supported): the Pest desk already renders a
 * pressure-versus-threshold meter with a labelled notch, degree-day and
 * leaf-wetness advisory lines, resistance history plus persisted field
 * resistance, a weed screen, beneficial planning, a protection-label catalogue
 * and a guided triage wizard over the server preview; but there is no field
 * pest card with scouting age and author, no scouting walk sheet with zone
 * counts and a noise range, no threshold drawer separating the drivers, no
 * spray dialog with PHI/REI, WPS and the resistance increment, and no season
 * comparison of threshold, calendar and no-treatment programmes.
 *
 * Results (prompt_results/agent-readiness-v6/ipm-scout-farmer):
 * partially ready; the IPM decision loop is real in source - free field walks
 * and paid visits write bounded history, degree-day/leaf-wetness/economic
 * threshold advice comes from persisted stand state and live weather, the
 * spray booking gate refuses without a fresh matching scout or above-threshold
 * pressure, label and resistance gates run at booking and activation, and
 * beneficial releases suppress named guilds until a broad-spectrum spray -
 * findings 2 medium, 3 low: the threshold is not re-checked at activation or
 * resume (IPM-01), a zone-scoped walk persists whole-field pressure (IPM-02),
 * the alert uses a 7-day peak while the gate uses the latest read (IPM-03),
 * prompt-named maps are absent (IPM-04) and the scout pressure ignores the
 * weather input used at settlement (IPM-05); economics not verifiable.
 */
const prompt = loadPrompt('scenario-prompts/40-ipm-scout-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each scouting record shows its age, author and noise range, and stale records are marked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The pressure-versus-threshold meter is real and labelled...
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Crop protection' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: scouting records show neither an age chip, an author, a noise range nor a stale mark - the record list prints raw day fields, so "is this count fresh?" is a reading exercise',
    );
    const history = office.getByRole('region', { name: 'Scouting history' });
    await expect(history).toBeVisible();
    for (const chip of ['Age', 'Author', 'Noise range', 'Stale']) {
      await expect(history.getByText(chip).first()).toBeVisible();
    }
    // Engine authority (stage 2): a free walk carries a fixed ±12% noise band
    // scaled by sensors; a paid visit costs 1,500c + 25c/acre and 0.5-4 owner
    // hours. IPM-02: a zone-scoped walk must not persist as whole-field truth.
    await expect(history.getByText(/±12%/).first()).toBeVisible();
    await expect(history.getByText(/1,500/).first()).toBeVisible();
    await expect(history.getByText(/25¢\/acre/).first()).toBeVisible();
    await expect(history.getByText(/0\.5 to 4 hours/).first()).toBeVisible();
    await expect(history.getByText(/zone-scoped/i).first()).toBeVisible();
  });

  test('The threshold drawer shows degree-day, leaf-wetness and crop-value drivers separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Degree-day and leaf-wetness advisory lines do exist today...
    const degreeDays = office.getByRole('region', { name: 'Degree-day advisory' });
    if (await degreeDays.isVisible().catch(() => false)) {
      await expect(degreeDays).toBeVisible();
    }
    test.fail(
      true,
      'gap: no threshold drawer separates degree-day, leaf-wetness and crop-value drivers - thresholdStatus collapses every driver into one pressure number and one threshold number',
    );
    const drawer = office.getByRole('region', { name: 'Threshold drawer' });
    await expect(drawer).toBeVisible();
    for (const driver of [
      'Degree-days',
      'Leaf-wetness pressure',
      'Crop value',
      'Stage susceptibility',
    ]) {
      await expect(drawer.getByText(driver)).toBeVisible();
    }
    await expect(drawer.getByText(/treat|wait/i).first()).toBeVisible();
    // IPM-05 (Low): the scouting history pressure is computed without the
    // weather input that settlement passes, so it can diverge from the
    // pressure that settles the loss; the drawer must use the same weather.
    await expect(drawer.getByText(/same weather as settlement/i)).toBeVisible();
  });

  test('A spray preview shows label limits, rate, PHI/REI, WPS state and the resistance increment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Quick actions' })).toBeVisible();
    test.fail(
      true,
      'gap: no spray decision dialog previews label limits, rate, PHI/REI, WPS state and the resistance increment together - they arrive only as flattened preview details, and there is no WPS row',
    );
    const spray = office.getByRole('region', { name: 'Spray decision' });
    await expect(spray).toBeVisible();
    for (const line of ['Label', 'Rate', 'PHI', 'REI', 'WPS', 'Resistance increment']) {
      await expect(spray.getByText(line).first()).toBeVisible();
    }
    await expect(spray.getByText(/net benefit/i)).toBeVisible();
    // IPM-01 (Medium): the threshold gate runs only at booking, so a queued or
    // resumed spray is activated after the 45-day scout freshness can lapse.
    // Activation and resume must run the same gate.
    await expect(spray.getByText(/re-checked at activation/i)).toBeVisible();
    await expect(spray.getByText(/45 days/).first()).toBeVisible();
  });

  test('A beneficial release shows its target guild, persistence remaining and which sprays end it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The beneficial releases section and planner are real...
    await expect(office.getByRole('heading', { name: 'Beneficial releases' })).toBeVisible();
    test.fail(
      true,
      'gap: the beneficial release card shows no target guild, persistence remaining or list of sprays that would end the release',
    );
    const card = office.getByRole('region', { name: 'Beneficials card' });
    await expect(card).toBeVisible();
    await expect(card.getByText(/target guild/i)).toBeVisible();
    await expect(card.getByText(/persistence/i)).toBeVisible();
    await expect(card.getByText(/sprays? that (would )?end/i)).toBeVisible();
    // Engine authority (stage 5): suppression has a 0.4 floor so one release is
    // meaningful, and a broad-spectrum insecticide removes active releases.
    await expect(card.getByText(/0\.4/)).toBeVisible();
    await expect(card.getByText(/broad-spectrum/i)).toBeVisible();
  });

  test('The resistance strip distinguishes observed history from a projection.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Resistance history and persisted field resistance are shown...
    await expect(office.getByRole('heading', { name: 'Resistance history' })).toBeVisible();
    await expect(office.getByText('Persisted field resistance')).toBeVisible();
    test.fail(
      true,
      'gap: the resistance history lists observed records only, with no projected trajectory separated from them - and the engine spray gate is stated as not published',
    );
    const strip = office.getByRole('region', { name: 'Resistance strip' });
    await expect(strip).toBeVisible();
    await expect(strip.getByText(/observed/i).first()).toBeVisible();
    await expect(strip.getByText(/projection/i).first()).toBeVisible();
    // Engine authority (stage 6): the gate is 0.9, an under-dose adds 0.15 and
    // a mechanical pass relieves pressure; the projection is hypothetical.
    await expect(strip.getByText(/0\.9/)).toBeVisible();
    await expect(strip.getByText(/0\.15/)).toBeVisible();
    await expect(strip.getByText(/not a settled state/i)).toBeVisible();
  });

  test('The season comparison shows threshold, calendar and no-treatment outcomes on the same axes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Pest groups' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no season comparison of threshold, calendar and no-treatment programmes in cash, grade and resistance - beneficialComparison compares two beneficials, not three programmes',
    );
    const comparison = office.getByRole('region', { name: 'Season comparison' });
    await expect(comparison).toBeVisible();
    for (const column of ['Threshold', 'Calendar', 'No treatment']) {
      await expect(comparison.getByText(column).first()).toBeVisible();
    }
    await expect(comparison.getByText(/cost/i).first()).toBeVisible();
    await expect(comparison.getByText(/resistance/i).first()).toBeVisible();
  });

  test('Pressure, threshold and resistance are read from engine values; any unpublished value shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Pest & scouting records' })).toBeVisible();
    // Engine authority (stage 1): the scouting history read is phase-free and
    // read-only, combining paid visits and field walks with a summary.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of ['get_scouting_history', 'get_field_status']) {
        const tool = context.tools?.find((entry) => entry.name === name);
        expect(tool, `${name} is advertised`).toBeDefined();
        expect(tool?.readOnly, `${name} only reads`).toBe(true);
        expect(tool?.phase, `${name} works in every phase`).toBe('*');
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: a missing resistance or pressure value is silently omitted; nothing prints an honest "unavailable" state for it',
    );
    await expect(
      office.getByRole('region', { name: 'Unavailable values' }),
    ).toBeVisible();
    await expect(office.getByText(/not published|unavailable/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the pest card or spray dialog; fields, products and beneficials are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Pest & scouting records' })).toBeVisible();
    test.fail(
      true,
      'gap: the Pest desk prints raw record ids in the open (mono ids in scouting and pest-group rows), with no disclosure',
    );
    await noEngineIds(page);
  });

  test('Rate and zone counts are bounded, unit-labelled and defaulted; an out-of-label rate explains itself at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Pest & scouting records' })).toBeVisible();
    test.fail(
      true,
      'gap: no rate or zone-count input is rendered on the pest surface, so none is bounded, unit-labelled or defaulted, and an out-of-label rate has nothing to explain itself against',
    );
    await expect(
      office.getByRole('region', { name: 'Spray rate' }),
    ).toBeVisible();
    const rate = office.getByRole('spinbutton', { name: /rate/i }).first();
    await expect(rate).toBeVisible();
    await expect(rate).toHaveAttribute('max');
    await expect(office.getByText(/per acre|\/ac/).first()).toBeVisible();
    // Zone counts are bounded whole numbers and the focus is a two-option
    // segmented control defaulting to the open field.
    await expect(office.getByText(/whole numbers/i).first()).toBeVisible();
  });

  test('The threshold line, scouting age and resistance streak sit beside every choice, and the projection is visually distinct from observed history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Pest & scouting records' })).toBeVisible();
    test.fail(
      true,
      'gap: no spray choice carries the threshold line, scouting age and resistance streak beside it, and no projection is shown at all',
    );
    const beside = office.getByRole('region', { name: 'Context beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/threshold/i)).toBeVisible();
    await expect(beside.getByText(/scouting age/i)).toBeVisible();
    await expect(beside.getByText(/streak/i)).toBeVisible();
    // IPM-03 (Low): the alert reads a 7-day peak while the gate reads the
    // latest record, so the two can contradict each other; both must use the
    // same latest decision.
    await expect(beside.getByText(/latest read/i).first()).toBeVisible();
  });

  test('A spray ends in an in-dialog receipt, and a test names it: spraying below the threshold shows a negative net-benefit line before the pass can be confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Quick actions' })).toBeVisible();
    test.fail(
      true,
      'gap: no spray receipt exists, and no net-benefit line turns negative when pressure is below the threshold before confirm',
    );
    const receipt = office.getByRole('region', { name: 'Spray receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/net benefit/i)).toBeVisible();
    await expect(receipt.getByText(/below (the )?threshold/i)).toBeVisible();
  });
});
