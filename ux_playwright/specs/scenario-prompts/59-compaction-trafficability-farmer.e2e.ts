import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Compaction-and-trafficability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Field desk with a ground card; a
 * Wait-or-go dialog; a Drainage panel; a Tillage planner; a Work-windows
 * strip; suggestion cards ("Field 3 has been unworkable 4 days - tile would
 * reopen it"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/59-compaction-trafficability-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Trafficability is shown with a reason and the next dry window before any pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const environment = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(environment).toBeVisible();
    await expect(environment.getByText('trafficable')).toBeVisible();
    test.fail(
      true,
      'gap: a trafficable field shows no reason line (it renders only when blocked) and no next dry window is shown anywhere',
    );
    await expect(office.getByText(/next dry window|next window/i)).toBeVisible();
  });

  test('An override shows its extra wear and fuel and is never pre-selected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no Wait-or-go dialog, so no override toggle with extra wear and fuel exists',
    );
    await expect(office.getByRole('region', { name: 'Wait-or-go' })).toBeVisible();
  });

  test('Drainage install and repair show their cost and the field state they change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The field board really does publish the water state per field...
    const environment = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(environment.getByText(/ponding/i).first()).toBeVisible();
    // ...but no install/repair cost or drainage action is on it.
    test.fail(
      true,
      'gap: only a drainage-retained percentage is shown - there is no tile install or repair with its cost and the field state it would change',
    );
    await expect(
      office.getByRole('region', { name: 'Drainage' }),
    ).toBeVisible();
  });

  test('Compaction is shown as an effect on yield, separate from operation cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the field desk shows no compaction band, no yield factor and no separation from operation cost',
    );
    await expect(office.getByText(/compaction/i)).toBeVisible();
  });

  test('Work windows are shown per operation type, not as one global status.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the field board carries one spray status line, not per-operation spray/harvest/outdoor windows',
    );
    await expect(office.getByRole('region', { name: 'Work windows' })).toBeVisible();
  });

  test('The pass form uses pickers for machine and operator, and the override is off by default with its extra wear and fuel shown before a second confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no pass form at all, so no machine/operator pickers and no off-by-default override with a second confirm',
    );
    await expect(
      office.getByRole('checkbox', { name: /go anyway|override/i }),
    ).not.toBeChecked();
  });

  test('A gated pass writes its reason on the control and offers the wait-for-window action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no gated pass control exists - nothing writes a gate reason on a control or offers a wait-for-window action',
    );
    await expect(office.getByText(/wait - plan for day/i)).toBeVisible();
  });

  test('The dialog keeps a receipt with the run or paused day, compaction change, fuel and wear until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no pass is run or queued, so there is no receipt with a run/paused day, compaction change, fuel or wear',
    );
    await expect(office.getByRole('region', { name: 'Pass receipt' })).toBeVisible();
  });

  test('At 360 px the Wait-or-go dialog has no horizontal overflow and both choices are full-width 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Wait-or-go dialog to measure - only the office dialog can be checked at 360 px',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Wait-or-go' }),
    ).toBeVisible();
  });

  test("Axe reports no serious or critical violation on the ground card or the dialog, and the diamond's accessible name matches its visible band.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no moisture diamond with a band word and WFPS to compare an accessible name against',
    );
    await expect(office.getByText(/WFPS|water-filled/i)).toBeVisible();
  });
});
