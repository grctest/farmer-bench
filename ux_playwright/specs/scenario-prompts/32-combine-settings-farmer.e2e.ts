import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Combine-settings farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Equipment desk with a Machine care
 * wizard and a Power panel; a Combine settings panel inside the harvest
 * order; a harvest planner; suggestion cards ("Rotor loss is rising - reduce
 * ground speed"); journal lines and inbox alerts.
 *
 * Analysis (Partially supported): the Equipment desk already reads condition,
 * fuel, header/loss fields, power match, service, repair and calibration, and
 * the crop desk reads harvest readiness and moisture bands, but no combine
 * setting is adjustable anywhere in the player UI, no header can be chosen in
 * the harvest order, and nothing previews a lever's effect on loss or cracked
 * grain before booking.
 */
const prompt = loadPrompt('scenario-prompts/32-combine-settings-farmer.md');

/** The Equipment desk with the first machine's dossier open. */
async function machineDossier(page: import('@playwright/test').Page) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Equipment fleet summary' }),
  ).toBeVisible();
  await office.getByRole('button', { name: /^Select machine / }).first().click();
  await expect(office.getByRole('region', { name: /^Dossier for/ })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every combine lever is either adjustable with a visible effect or explicitly unavailable.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    // The dossier does read back header and loss fields...
    await expect(office.getByRole('heading', { name: 'Header & loss' })).toBeVisible();
    test.fail(
      true,
      'gap: no combine settings panel exists - action-catalog.ts:259 gives the harvest order only machine and operator, and no concave, fan, rotor, sieve or ground-speed control exists in src/_astro/src, so no lever is adjustable and none is explicitly unavailable',
    );
    const settings = office.getByRole('region', { name: 'Settings panel' });
    await expect(settings).toBeVisible();
    for (const lever of ['Concave', 'Fan', 'Rotor', 'Sieve', 'Ground speed']) {
      const control = settings
        .getByRole('spinbutton', { name: new RegExp(`^${lever}`) })
        .or(settings.getByRole('slider', { name: new RegExp(`^${lever}`) }))
        .or(settings.getByRole('combobox', { name: new RegExp(`^${lever}`) }));
      await expect(control).toBeVisible();
    }
  });

  test('The header card states crop scope, power and switch time before the harvest order.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    // The dossier does run a power check against the machine's implements.
    await expect(office.getByRole('heading', { name: 'Power check' })).toBeVisible();
    test.fail(
      true,
      'gap: the machine dossier has no header card with crop scope, power need and switch time before a harvest order - the header is only read back from the machine record',
    );
    const header = office.getByRole('region', { name: 'Header card' });
    await expect(header).toBeVisible();
    await expect(header.getByText(/crop scope/i)).toBeVisible();
    await expect(header.getByText(/power/i)).toBeVisible();
    await expect(header.getByText(/switch time/i)).toBeVisible();
    await expect(header.getByText(/rock trap/i)).toBeVisible();
  });

  test('The harvest report separates header, rotor, cracked-grain and moisture losses.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByRole('heading', { name: 'Header & loss' })).toBeVisible();
    test.fail(
      true,
      'gap: no harvest report separates header, rotor, cracked-grain and moisture losses - "Header & loss" is a read-only label sweep with suffix-guessed units and no cause split',
    );
    const report = office.getByRole('region', { name: 'Harvest report' });
    await expect(report).toBeVisible();
    for (const cause of ['Header loss', 'Rotor loss', 'Cracked grain', 'Moisture loss']) {
      await expect(report.getByText(cause)).toBeVisible();
    }
  });

  test('A rock strike costs repair time and money and appears in the ledger.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    // Repair state is published for the selected machine.
    await expect(office.getByRole('heading', { name: 'Repair & resume' })).toBeVisible();
    test.fail(
      true,
      'gap: no rock-strike event, repair time or repair cost appears in the ledger - the rock trap is not even read on the machine',
    );
    const repair = office.getByRole('region', { name: 'Repair card' });
    await expect(repair).toBeVisible();
    await expect(repair.getByText(/rock/i)).toBeVisible();
    await expect(repair.getByText(/downtime|days/i)).toBeVisible();
    await expect(repair.getByText(/\$/)).toBeVisible();
  });

  test('A grounded machine pauses its work orders and resumes them after repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: the work-order list shows statuses but no grounded-machine link that names the paused orders and the repair that resumes them',
    );
    const paused = page.getByRole('region', { name: 'Paused orders' });
    await expect(paused).toBeVisible();
    await expect(paused.getByText(/grounded|out of service/i).first()).toBeVisible();
    await expect(paused.getByRole('button', { name: /repair/i }).first()).toBeVisible();
  });

  test('The work window is revalidated when a queued order runs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no queue row shows a revalidated work window at activation, nor the reason when the window closed',
    );
    await expect(page.getByText(/revalidat/i).first()).toBeVisible();
  });

  test("The operator's skill is shown on the order and reflected in completion.", async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByRole('heading', { name: 'Service' })).toBeVisible();
    test.fail(
      true,
      'gap: the machine dossier shows no bound operator or skill, and no completion effect of that skill - the harvest order takes an operator picker only',
    );
    const operator = office.getByRole('region', { name: 'Operator' });
    await expect(operator).toBeVisible();
    await expect(operator.getByText(/skill/i)).toBeVisible();
  });

  test('Fuel, wear and repair post to the ledger.', async ({ page }) => {
    const office = await machineDossier(page);
    // Fuel and condition are real gauges today...
    await expect(office.getByText(/fuel/i).first()).toBeVisible();
    await expect(
      office.getByRole('progressbar', { name: /^Condition / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: fuel and condition are shown as gauges, but no ledger lines for fuel, wear or repair are rendered',
    );
    const ledger = office.getByRole('region', { name: 'Ledger' });
    await expect(ledger).toBeVisible();
    await expect(ledger.getByText(/fuel/i).first()).toBeVisible();
    await expect(ledger.getByText(/wear/i).first()).toBeVisible();
    await expect(ledger.getByText(/repair/i).first()).toBeVisible();
  });

  test('The season view compares settings by crop with the resulting losses.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByRole('heading', { name: 'Header & loss' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no season view comparing settings per crop against the losses they produced - no settings history is stored anywhere',
    );
    await expect(
      office.getByRole('region', { name: 'Season comparison' }),
    ).toBeVisible();
    await expect(office.getByText(/settings used/i)).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the settings panel, header card or harvest report; the machine and header are named as the player knows them.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByRole('region', { name: /^Dossier for/ })).toBeVisible();
    test.fail(
      true,
      'gap: the Equipment desk prints raw record ids in the open (mono machine ids in the fleet rows and the dossier title), with no disclosure',
    );
    await noEngineIds(page);
  });

  test('Every lever is bounded, unit-labelled and defaulted to the recommended setting; an out-of-band entry shows its error at the lever and cannot reach Review.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByRole('heading', { name: 'Header & loss' })).toBeVisible();
    test.fail(
      true,
      'gap: no combine levers exist, so none is bounded, unit-labelled or defaulted, and no out-of-band error is shown at a lever',
    );
    const settings = office.getByRole('region', { name: 'Settings panel' });
    await expect(settings).toBeVisible();
    await expect(settings.getByText(/recommended/i).first()).toBeVisible();
    await expect(settings.getByText(/out of range|min|max/i).first()).toBeVisible();
  });

  test('The current machine state (condition, fuel, header, operator) sits beside each choice, and the estimate losses are visually distinct from the settled report.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByText(/condition/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no choice panel carrying condition, fuel, header and operator beside it, and no estimate-versus-settled loss distinction - the loss rows are one undifferentiated readout',
    );
    await expect(
      office.getByRole('region', { name: 'Current state beside choice' }),
    ).toBeVisible();
    await expect(office.getByText(/\(estimate\)/i).first()).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('The harvest order ends in an in-dialog receipt, and a test names it: changing ground speed changes the previewed rotor loss and cracked grain before booking.', async ({
    page,
  }) => {
    const office = await machineDossier(page);
    await expect(office.getByRole('heading', { name: 'Header & loss' })).toBeVisible();
    test.fail(
      true,
      'gap: ground speed is not an adjustable control and no previewed rotor loss or cracked-grain figure responds to it before booking - the harvest order exposes only machine and operator',
    );
    const settings = office.getByRole('region', { name: 'Settings panel' });
    await expect(settings.getByRole('slider', { name: /^Ground speed/ })).toBeVisible();
    await expect(settings.getByText(/rotor loss/i)).toBeVisible();
    await expect(settings.getByText(/cracked grain/i)).toBeVisible();
    await expect(settings.getByRole('button', { name: 'Reset to recommended' })).toBeVisible();
  });
});
