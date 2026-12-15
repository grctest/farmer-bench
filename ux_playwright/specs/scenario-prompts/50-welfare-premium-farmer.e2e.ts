import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Welfare-premium farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Herd card and a Welfare Desk screen with
 * Score, Care, Housing, Husbandry, Transport, Premium and History tabs; a
 * welfare band meter on the herd tile; suggestion cards ("Herd is 10 days
 * since foot trim - gangrene risk"); journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/50-welfare-premium-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The welfare band shows its contributing factors and trend.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the welfare band is only a badge on a herd row; its contributing factors render only inside a herd page and no trend is drawn',
    );
    await expect(office.getByText(/Welfare parts/)).toBeVisible();
  });

  test('Care tasks show intervals, coverage and gaps.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no care ledger with per-task intervals, coverage or a gap list; care appears only as a due badge when a herd exists',
    );
    await expect(office.getByText(/coverage/i)).toBeVisible();
  });

  test('Housing shows capacity, rest days, residual and stocking density.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity')).toBeVisible();
    test.fail(
      true,
      'gap: the Housing capacity card shows head against capacity only; rest days, residual and stocking density live on the separate Pasture board and need established paddocks',
    );
    await expect(office.getByText(/AU\/ha/)).toBeVisible();
  });

  test('Transport shows the condition and hours actually used, shrink and mortality risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no transport planner on the Animals desk showing condition, hours used, shrink or mortality risk',
    );
    await expect(office.getByText(/shrink/i)).toBeVisible();
  });

  test('The premium screen distinguishes the welfare multiplier, the processor floor and outlets that ignore the standard.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Premium screen or outlet comparison; a welfare badge on a herd row shows a multiplier with no outlet distinction',
    );
    await expect(office.getByText(/processor floor/i)).toBeVisible();
  });

  test('A welfare rejection names the failing factors and the recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no welfare rejection surface names failing factors or a recovery path; the sale block only states a reason and days remaining',
    );
    await expect(
      office.getByText(/welfare band is below the minimum standard/i),
    ).toBeVisible();
  });

  test('Care and premium post once, with no repeated shearing or care credit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no care-round or premium receipt to prove a single posting; no de-duplication is visible on the desk',
    );
    await expect(office.getByText(/care credit/i)).toBeVisible();
  });

  test('Herds, tasks, outlets and crew are pickers; no raw id or tool name appears on the Welfare Desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Welfare Desk with Score/Care/Housing/Husbandry/Transport/Premium/History tabs to hold pickers',
    );
    await expect(office.getByRole('tab', { name: 'Premium' })).toBeVisible();
  });

  test('Head, hours and condition are bounded, unit-labelled and defaulted from the lot; the transport limit is shown before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no transport booking form exists, so head, hours and condition are neither bounded nor shown against a limit',
    );
    await expect(office.getByText(/transport limit/i)).toBeVisible();
  });

  test('The sale comparison states per outlet whether it pays the multiplier, applies a floor or ignores welfare, and the premium is marked estimate until settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-outlet sale comparison and no estimate-to-settled premium line',
    );
    await expect(office.getByText(/premium estimate/i)).toBeVisible();
  });

  test('A skipped care task is visible with its reason, not silently reassigned.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no care roster or skipped-task row exists on the Animals desk',
    );
    await expect(office.getByText(/skipped/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the estimate-to-settled premium transition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no premium line marked estimate and then settled for a test to name',
    );
    await expect(office.getByText(/premium .*settled/i)).toBeVisible();
  });
});
