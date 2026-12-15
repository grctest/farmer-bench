import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Vertebrate-pest farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk with a Wildlife tab; a field
 * wildlife card with observed pressure and staleness; a scouting sheet; a
 * control catalog; an install dialog; a control timeline with expiry; a
 * complaint card; a standing panel; a season comparison; suggestion cards and
 * journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/62-vertebrate-pest-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Observed pressure shows its age, noise range and confidence word.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The scouting card really exists and asks for a first observation...
    await expect(
      office.getByRole('heading', { name: 'Wildlife scouting' }),
    ).toBeVisible();
    await expect(office.getByText(/Scout to start a season log/)).toBeVisible();
    // ...but there is no observation, and the noise range is never shown.
    test.fail(
      true,
      'gap: no wildlife observation exists at the start, and the scouting chip (when present) shows age and confidence but never a noise range for the pressure',
    );
    await expect(office.getByText(/noise range/i)).toBeVisible();
  });

  test('A control shows target species, crop coverage, cost, efficacy and expiry before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no control catalog card with target species, crop coverage, cost, efficacy and expiry before purchase',
    );
    await expect(office.getByText(/crop coverage/i)).toBeVisible();
  });

  test('An expired control is visibly expired and stops claiming protection.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no control is installed, and no expired state with its protection removed is rendered',
    );
    await expect(
      office.getByRole('region', { name: 'Control timeline' }),
    ).toBeVisible();
  });

  test('A complaint shows its field, its claimed damage and the standing effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no neighbour complaint card - no field, claimed damage or standing effect is shown',
    );
    await expect(office.getByRole('region', { name: 'Complaint' })).toBeVisible();
  });

  test('Scouting or installing does not invent damage that was not already there.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife scouting' }),
    ).toBeVisible();
    // With no observation the card shows no damage figure at all...
    test.fail(
      true,
      'gap: there is no damage estimate readout that could be checked for being engine-derived rather than invented by a scout or install',
    );
    await expect(office.getByText(/damage estimate/i)).toBeVisible();
  });

  test('The season comparison shows protected and unprotected fields on the same axes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protected-versus-unprotected season comparison on the pest desk',
    );
    await expect(
      office.getByRole('region', { name: 'Season comparison' }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - hidden pressure, a future damage estimate - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife scouting' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: hidden pressure and future damage are simply absent - no unavailable state is rendered for either',
    );
    await expect(office.getByText(/hidden pressure/i)).toBeVisible();
  });

  test('The install dialog uses pickers for field and control, and an incompatible control is listed with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no install dialog with field and control pickers, and no incompatible control listed with a reason',
    );
    await expect(
      office.getByRole('combobox', { name: /control/i }),
    ).toBeVisible();
  });

  test('The install receipt - control, field, cost, expiry - stays in the dialog until dismissed, and a queued install is labelled queued.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no install occurs, so no receipt with control, field, cost and expiry exists, and a queued install is never labelled',
    );
    await expect(
      office.getByRole('region', { name: 'Install receipt' }),
    ).toBeVisible();
  });

  test('Expected reduction is labelled an estimate; a missing efficacy says "not published", never 100%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no expected-reduction figure is shown, so it is never labelled an estimate, and no missing efficacy renders "not published"',
    );
    await expect(office.getByText(/efficacy not published/i)).toBeVisible();
  });

  test('At 360 px the catalog and dialog have no horizontal overflow, and axe reports no serious or critical violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no control catalog or install dialog - only the pest desk can be scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Control catalog' }),
    ).toBeVisible();
  });
});
