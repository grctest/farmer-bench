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
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no card distinguishes field moisture, lot moisture, equilibrium moisture and the safe-storage target; moisture appears only as one lot figure',
    );
    await expect(
      office.getByRole('region', { name: /^Moisture$/ }),
    ).toBeVisible();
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
      'gap: there is no dryer estimate card with capacity, accepted versus overflow bushels, fuel and cost before a batch',
    );
    await expect(
      office.getByRole('region', { name: /^Dryer preview$/ }),
    ).toBeVisible();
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
      'gap: no batch result is rendered at all, so an overflowed batch cannot be reported as partial',
    );
    await expect(office.getByText(/partial batch/i).first()).toBeVisible();
  });

  test('Wet-holding clocks and risk warnings appear before loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: a lot lists wet-holding hours and a window-exceeded flag only after the fact; no warning card turns the clock into an action before loss',
    );
    await expect(
      office.getByRole('region', { name: /^Storage risk$/ }),
    ).toBeVisible();
  });

  test('Night shrink posts once with a cause.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Night shrink line with its cause is shown on the storage surface',
    );
    await expect(
      office.getByRole('region', { name: /^Night shrink$/ }),
    ).toBeVisible();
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
      'gap: no aeration panel shows the outside humidity it used, an equilibrium target or an honest unavailable state',
    );
    await expect(
      office.getByRole('region', { name: /^Aeration$/ }),
    ).toBeVisible();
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
      'gap: no sale ticket on the storage surface separates gross bushels, moisture shrink, drying charge, grade and net',
    );
    await expect(
      office.getByRole('region', { name: /^Sale ticket$/ }),
    ).toBeVisible();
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
      'gap: no outlet comparison states the moisture and grade gates each outlet enforces',
    );
    await expect(
      office.getByRole('region', { name: /^Outlet gates$/ }),
    ).toBeVisible();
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
      'gap: there is no season view reconciling fuel, shrink, dockage, spoilage and sales',
    );
    await expect(
      office.getByRole('region', { name: /^Season view$/ }),
    ).toBeVisible();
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
      'gap: no dryer or aeration inputs exist on the desk, so batch size, airflow, hours and target are neither bounded nor unit-labelled',
    );
    await expect(office.getByText(/fan hours/i).first()).toBeVisible();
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
      'gap: no dryer or aeration dialog exists with current moisture and humidity state, an in-dialog receipt or a repeat action',
    );
    await expect(
      office.getByRole('region', { name: /^Aeration dialog$/ }),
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
    await expect(
      office.getByRole('region', { name: /^Lot card$/ }),
    ).toBeVisible();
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
  });
});
