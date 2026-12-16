import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Grain dry-down and moisture farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Grain desk with Field, Lots, Dryer,
 * Aeration, Risk and Sell tabs; the storage card; the weather strip;
 * suggestion cards ("Lot C-2 is 2 points above safe storage - dry today");
 * journal lines and inbox alerts.
 *
 * Analysis (Partially supported): the Storage desk already shows moisture,
 * wet-holding hours, heating and mycotoxin risk per lot, the lot passport and
 * settlement ticket are honest, and a dry-grain action exists; but there is no
 * Grain desk, no dryer batch queue with accepted versus overflow bushels, no
 * aeration action or equilibrium verdict, no field-moisture dry-down card, and
 * the season never reconciles what wet handling cost.
 *
 * Results (prompt_results/agent-readiness-v6/drydown-moisture-farmer):
 * partially ready; moisture truth is state-derived almost everywhere -
 * harvest moisture comes from the stand, handling profile, clock, seed and
 * climate, aeration air from the weather with caller overrides echoed as
 * ignored, drying is capacity-planned and once-keyed, and Night shrink and
 * silo heating post real losses - findings 1 medium, 3 low: D31-R1 an
 * over-capacity dry_batch commits a partial dry and charge under
 * CAPACITY_EXCEEDED, D31-R2 resolveAerationHumidity is dead, D31-R3 the
 * storage readout resolves weather differently from the aeration tool, and
 * D31-R4 aeration can re-wet a lot without stamping a wet clock; economics not
 * established.
 */
const prompt = loadPrompt('scenario-prompts/31-drydown-moisture-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Field moisture, lot moisture, equilibrium moisture and the safe-storage target are distinct numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk does publish lot moisture and storage status per structure.
    await expect(office.getByText('Storage records').first()).toBeVisible();
    const status = office.getByText('Storage status').first();
    if (await status.isVisible().catch(() => false)) {
      await expect(status).toBeVisible();
    }
    // Engine authority (stage 1): the field and storage reads are read-only
    // and available in every phase.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of ['get_field_status', 'get_storage_status']) {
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
      'gap: no card distinguishes field moisture, lot moisture, equilibrium moisture and the safe-storage target - moisture appears only as one lot figure, and equilibrium is computed server-side but never shown',
    );
    const moisture = office.getByRole('region', { name: 'Moisture' });
    await expect(moisture).toBeVisible();
    for (const label of [
      'Field moisture',
      'Lot moisture',
      'Equilibrium moisture',
      'Safe-storage target',
    ]) {
      await expect(moisture.getByText(label)).toBeVisible();
    }
  });

  test('A dryer preview shows capacity, accepted and overflow bushels, fuel and cost before the batch.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the dryer is a bare "Dry stored grain" form with no batch queue, capacity, accepted-versus-overflow preview, fuel gauge or heat-damage warning - a partial batch cannot be understood before or after it runs',
    );
    const dryer = office.getByRole('region', { name: 'Dryer preview' });
    await expect(dryer).toBeVisible();
    await expect(dryer.getByText(/capacity/i)).toBeVisible();
    await expect(dryer.getByText(/accepted/i)).toBeVisible();
    await expect(dryer.getByText(/overflow/i)).toBeVisible();
    await expect(dryer.getByText(/fuel/i)).toBeVisible();
    await expect(dryer.getByText(/cost/i)).toBeVisible();
  });

  test('A partial batch is reported as partial, never as full success.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: D31-R1 (Medium) - no batch result is rendered at all, and the engine-side over-capacity dry_batch dries the accepted bushels, merges the overflow, posts fee and fuel, then returns CAPACITY_EXCEEDED (ok: false) with the state committed (storage.ts:1460-1685; dispatcher.ts:1526-1600), so a partial dry reads as a rejection and an identical retry is served from the idempotency cache',
    );
    await expect(office.getByText(/partial batch/i).first()).toBeVisible();
    await expect(office.getByText(/overflow/i).first()).toBeVisible();
    // The ideal: a partial-fill status with the overflow remainder and the
    // next batch's arguments, and the fee receipt kept.
    await expect(office.getByText(/partial fill/i).first()).toBeVisible();
    await expect(office.getByText(/next batch/i).first()).toBeVisible();
    await expect(office.getByText(/fee posted/i).first()).toBeVisible();
  });

  test('Wet-holding clocks and risk warnings appear before loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    // Risk states are carried by words, not colour, in the lot table.
    const risk = office.getByText(/heating|wet holding|window exceeded/i).first();
    if (await risk.isVisible().catch(() => false)) {
      await expect(risk).toBeVisible();
    }
    test.fail(
      true,
      'gap: a lot lists wet-holding hours, and the limit appears only after selecting its record (protocol.ts:1456-1460), so no warning card turns the clock into an action before loss',
    );
    const panel = office.getByRole('region', { name: 'Storage risk' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/hours left|before loss|dry or sell/i)).toBeVisible();
    // D31-R4 (Low): aeration only clears a wet clock, it never stamps one, so
    // a lot re-wetted above the safe ceiling by humid air is still treated as
    // non-wet by the Night heating path (drying.ts:2190-2245;
    // market-system.ts:661-680).
    await expect(
      panel.getByText(/re-wetted.*wet clock|wet clock.*re-wetted/i).first(),
    ).toBeVisible();
  });

  test('Night shrink posts once with a cause.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: Night shrink and spoilage have no posting line with a cause - the engine applies the quantity/value shrink and heating loss once per Night to the lot (market-system.ts:640-710), but the player sees only a risk flag, not what Night did',
    );
    const shrink = office.getByRole('region', { name: 'Night shrink' });
    await expect(shrink).toBeVisible();
    await expect(shrink.getByText(/cause/i)).toBeVisible();
    await expect(shrink.getByText(/posted once|one posting/i)).toBeVisible();
    await expect(shrink.getByText(/bushels? lost|realized loss/i)).toBeVisible();
  });

  test('Aeration shows the humidity it used, or an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: aeration is unreachable from the UI although the engine supports it (storage.ts:2106,2380) - no panel shows the outside humidity it used, an equilibrium target, the fan cost or an honest unavailable state',
    );
    const aeration = office.getByRole('region', { name: 'Aeration' });
    await expect(aeration).toBeVisible();
    await expect(
      aeration.getByText(/humidity (used|unavailable)/i),
    ).toBeVisible();
    await expect(aeration.getByText(/equilibrium/i)).toBeVisible();
    await expect(aeration.getByText(/safe to aerate|cannot advise/i)).toBeVisible();
    // D31-R3 (Low): the readout's equilibrium uses dailyWeather(seed, day)
    // while the fan uses weatherForRunDay with climate and year, so the two
    // must be shown to resolve the same weather.
    await expect(aeration.getByText(/same weather as the fan/i)).toBeVisible();
    // D31-R2 (Low): one humidity resolver, and a caller RH is echoed as
    // ignored instead of trusted.
    await expect(aeration.getByText(/one humidity source/i)).toBeVisible();
    await expect(aeration.getByText(/relativeHumidityPct.*ignored/i)).toBeVisible();
  });

  test('The sale ticket separates gross bushels, moisture shrink, drying charge, grade and net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket on the storage surface separates gross bushels, moisture shrink, drying charge, grade and net - estimateSale rows exist in the sale wizard but not beside the lot',
    );
    const ticket = office.getByRole('region', { name: 'Sale ticket' });
    await expect(ticket).toBeVisible();
    for (const line of [
      'Gross bushels',
      'Moisture shrink',
      'Drying charge',
      'Grade',
      'Net',
    ]) {
      await expect(ticket.getByText(line)).toBeVisible();
    }
  });

  test('All outlets enforce the same moisture and grade gates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no outlet comparison states the moisture and grade gates each outlet enforces, so the same-gates promise is unproven on the desk',
    );
    const gates = office.getByRole('region', { name: 'Outlet gates' });
    await expect(gates).toBeVisible();
    await expect(gates.getByText(/moisture/i).first()).toBeVisible();
    await expect(gates.getByText(/grade/i).first()).toBeVisible();
    // Engine authority (stage 6): both elevator outlets share the same
    // moisture gate and price owner, and every consumed-lot outlet shares the
    // lien decision - the comparison should say so per outlet.
    await expect(gates.getByText(/same moisture gate/i).first()).toBeVisible();
    await expect(gates.getByText(/shared lien decision/i).first()).toBeVisible();
  });

  test('The season view reconciles fuel, shrink, dockage, spoilage and sales.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no season view reconciling fuel, shrink, dockage, spoilage and sales - the season recap has no storage block',
    );
    const season = office.getByRole('region', { name: 'Season view' });
    await expect(season).toBeVisible();
    for (const line of ['Fuel', 'Shrink', 'Dockage', 'Spoilage', 'Sales']) {
      await expect(season.getByText(line)).toBeVisible();
    }
  });

  test('No raw lot, bin or tool id is shown on the Grain desk; ids live only in the lot passport disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Storage desk prints raw structure and record ids in the open (mono ids on the bin strip and in the records list), with no passport disclosure',
    );
    await noEngineIds(page);
  });

  test('Batch size, airflow, hours and target are bounded, unit-labelled and defaulted from the lot and dryer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no dryer or aeration inputs exist on the desk, so batch size, airflow, hours and target are neither bounded nor unit-labelled nor defaulted',
    );
    await expect(office.getByText(/fan hours/i).first()).toBeVisible();
    await expect(office.getByRole('spinbutton', { name: /batch size/i })).toBeVisible();
  });

  test('The dryer and aeration dialogs show the current moisture and humidity state, and end on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no dryer or aeration dialog exists with current moisture and humidity state, an in-dialog receipt or a repeat action - the dry form is generic',
    );
    const dialog = office.getByRole('region', { name: 'Aeration dialog' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/current moisture/i)).toBeVisible();
    await expect(dialog.getByText(/humidity/i)).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: /dry the next batch/i }),
    ).toBeVisible();
  });

  test('The Grain desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lot card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Grain desk and no lot card to return focus to; axe and 360 px are checked on the Storage desk dialog instead',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('region', { name: 'Lot card' })).toBeVisible();
  });

  test('A test names the behaviour: aeration with no humidity reading renders "cannot advise", never a safe verdict.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no aeration verdict exists at all, so a missing humidity reading can neither say "cannot advise" nor claim safe',
    );
    await expect(office.getByText(/cannot advise/i).first()).toBeVisible();
    await expect(office.getByText(/^safe to aerate$/i)).toHaveCount(0);
  });
});
