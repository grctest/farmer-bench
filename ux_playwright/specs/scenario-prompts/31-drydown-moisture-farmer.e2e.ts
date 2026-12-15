import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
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
      'gap: no batch result is rendered at all - the dry form has no receipt with accepted/overflow bushels, so an overflowed batch cannot be reported as partial',
    );
    await expect(office.getByText(/partial batch/i).first()).toBeVisible();
    await expect(office.getByText(/overflow/i).first()).toBeVisible();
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
  });

  test('Night shrink posts once with a cause.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: Night shrink and spoilage have no posting line with a cause - the player sees a risk flag, not what Night did',
    );
    const shrink = office.getByRole('region', { name: 'Night shrink' });
    await expect(shrink).toBeVisible();
    await expect(shrink.getByText(/cause/i)).toBeVisible();
    await expect(shrink.getByText(/posted once|one posting/i)).toBeVisible();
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
