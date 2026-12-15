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
 */
const prompt = loadPrompt('scenario-prompts/32-combine-settings-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every combine lever is either adjustable with a visible effect or explicitly unavailable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: no combine settings panel exists; levers such as concave, fan, rotor, sieve and ground speed cannot be adjusted and have no visible loss effect',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Settings panel$/ }),
    ).toBeVisible();
  });

  test('The header card states crop scope, power and switch time before the harvest order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: the machine dossier has no header card with crop scope, power need and switch time before a harvest order',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Header card$/ }),
    ).toBeVisible();
  });

  test('The harvest report separates header, rotor, cracked-grain and moisture losses.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: no harvest report separates header, rotor, cracked-grain and moisture losses; the header and loss section prints one undifferentiated list',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Harvest report$/ }),
    ).toBeVisible();
  });

  test('A rock strike costs repair time and money and appears in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: no rock-strike event, repair time or repair cost appears in the ledger',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Repair card$/ }),
    ).toBeVisible();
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
    await expect(
      page.getByRole('region', { name: /^Paused orders$/ }),
    ).toBeVisible();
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
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      "gap: the machine dossier shows no bound operator or skill, and no completion effect of that skill",
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Operator$/ }),
    ).toBeVisible();
  });

  test('Fuel, wear and repair post to the ledger.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: fuel and condition are shown as gauges, but no ledger lines for fuel, wear or repair are rendered',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Ledger$/ }),
    ).toBeVisible();
  });

  test('The season view compares settings by crop with the resulting losses.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no season view comparing settings per crop against the losses they produced',
    );
    await expect(
      office.getByRole('region', { name: /^Season comparison$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the settings panel, header card or harvest report; the machine and header are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Equipment desk prints raw record ids in the open (mono machine ids in the fleet rows), with no disclosure',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await noEngineIds(page);
  });

  test('Every lever is bounded, unit-labelled and defaulted to the recommended setting; an out-of-band entry shows its error at the lever and cannot reach Review.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: no combine levers exist, so none is bounded, unit-labelled or defaulted, and no out-of-band error is shown at a lever',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Settings panel$/ }),
    ).toBeVisible();
  });

  test('The current machine state (condition, fuel, header, operator) sits beside each choice, and the estimate losses are visually distinct from the settled report.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no choice panel carrying condition, fuel, header and operator beside it, and no estimate-versus-settled loss distinction',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(
      office.getByRole('region', { name: /^Current state beside choice$/ }),
    ).toBeVisible();
  });

  test('The harvest order ends in an in-dialog receipt, and a test names it: changing ground speed changes the previewed rotor loss and cracked grain before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: ground speed is not an adjustable control and no previewed rotor loss or cracked-grain figure responds to it before booking',
    );
    await office.getByRole('button', { name: /^Select machine / }).first().click();
    await expect(office.getByText(/rotor loss/i).first()).toBeVisible();
  });
});
