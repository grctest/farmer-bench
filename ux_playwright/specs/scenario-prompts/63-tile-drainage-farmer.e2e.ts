import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Tile-drainage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Drainage desk with a field drainage card;
 * a Water-ops panel; a Repair queue; an Infrastructure list; suggestion cards
 * ("Storm damage: outlet blocked on Field 4"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/63-tile-drainage-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Outlet mode and blowout state are always visible on the field card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    // The per-field table really does carry the outlet and tile columns.
    await expect(office.getByRole('rowheader', { name: 'F-001' }).first()).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Outlet' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Tile' }).first(),
    ).toBeVisible();
  });

  test('Tile design inputs are validated against bounds with the range shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no tile install form, so spacing, depth and coefficient have no bounds or ranges to validate against',
    );
    await expect(office.getByRole('region', { name: 'Install dialog' })).toBeVisible();
  });

  test('Install and repair show cost before posting and reconcile to the ledger after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no install or repair control with a cost preview, and no ledger reconciliation after posting',
    );
    await expect(office.getByRole('region', { name: 'Repair queue' })).toBeVisible();
  });

  test('A storm-queued repair is distinguishable from a completed repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no repair queue renders queued versus repaired states; a failed asset only shows a "failed" badge',
    );
    await expect(office.getByText(/repair queued|queued for repair/i)).toBeVisible();
  });

  test('The payoff view separates capital, maintenance and workable days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no drainage payoff view separating install capital, repair cash and workable days',
    );
    await expect(office.getByRole('region', { name: 'Payoff' })).toBeVisible();
  });

  test('Spacing, depth and coefficient are bounded steppers with their ranges and units shown, and the field is a picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no install form with bounded spacing/depth/coefficient steppers or a field picker',
    );
    await expect(
      office.getByRole('spinbutton', { name: /spacing/i }),
    ).toBeVisible();
  });

  test('Expected drainage gain is labelled an estimate until the next weather tick settles it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no expected drainage gain is shown at all, so it is never labelled an estimate or marked settled',
    );
    await expect(office.getByText(/expected drainage gain/i)).toBeVisible();
  });

  test('The install/repair receipt - ft, coefficient, cost, reopen date - stays in the dialog until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no install or repair happens, so no receipt keeps ft, coefficient, cost and reopen date',
    );
    await expect(office.getByRole('region', { name: 'Install receipt' })).toBeVisible();
  });

  test('A missing soil-water value shows "not published", never a dry reading.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    // The table publishes "Not published" for a value it does not have...
    await expect(office.getByText('Not published').first()).toBeVisible();
    const table = office.getByRole('table').filter({ hasText: 'Retention' }).first();
    const row = table.getByRole('row', { name: /F-001/ }).first();
    await expect(row).toBeVisible();
    // ...and never invents a dry reading.
    await expect(row).not.toContainText(/\bdry\b/i);
  });

  test('At 360 px the install dialog has no horizontal overflow, and axe reports no serious or critical violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no install dialog - only the water desk inside the office dialog can be measured',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Water-ops' }),
    ).toBeVisible();
  });
});
