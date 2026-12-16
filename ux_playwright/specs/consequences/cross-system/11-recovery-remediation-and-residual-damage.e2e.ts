import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Recovery, remediation and residual damage - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Recovery tab on each entity drawer, the
 * vet dialog, the shop repair card, the drying card, the replant card, the cull
 * dialog, the residue test card and the Settlement desk.
 *
 * Analysis (Partially supported): recovery exists as fragments (an ordered sale
 * gate, herd withdrawal clocks, per-machine sprayer cleanout, a storage lot
 * passport, a repair quote with order resume and a year-boundary carryover), but
 * no entity shows one Recovery card that quotes each remedy against its
 * residual, prices the post-recovery asset, or records a once-only claim.
 *
 * Results (prompt_results/consequences/cross-system/11-recovery-remediation-and-residual-damage):
 * overall Partially functional; recovery actions are reachable and residual
 * state persists across the year boundary; findings 1 high (F11-01 repair is
 * priced from the pre-repair resale basis, restoring a near-worthless machine
 * to full value for one cent), 1 medium (F11-02 sale-side residue refusal has
 * no caller), 1 low (F11-03 failed residue test has no re-sample path).
 */
const prompt = loadPrompt('consequences/cross-system/11-recovery-remediation-and-residual-damage.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every remedy previews its cost, expected gain and residual.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    // The quote is real money in damage units (parts, labour, total, days).
    await expect(
      repair.getByText(/Parts|No repair quote reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the repair section quotes parts, labour, total and downtime, but no expected gain anywhere and no residual - RepairQuote carries parts, labour, total and days only (report; F11-01: the direct repair quote collapses to a 1-cent labour floor at condition 0 while the gain restores full value)',
    );
    await expect(repair.getByText(/expected gain/i).first()).toBeVisible();
  });

  test('Residual damage persists to resale, collateral and the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(office.getByText('Recovery sources')).toBeVisible();
    await expect(
      office.getByText(
        /No recovery values are reported for collateral, receivables, inventory or cash\./,
      ).or(office.getByRole('list', { name: 'Recovery sources' })),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Recovery sources panel lists collateral and receivable values, but no residual damage is carried into resale quotes or across the year boundary (report; gate 5 passes - no residual field is cleared at day 365 - while gate 8 fails the repair-then-resell case because F11-01 erases the residual for free)',
    );
    await expect(office.getByText(/residual/i).first()).toBeVisible();
  });

  test('A second claim or duplicate completion is blocked and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(office.getByText('Recovery sources')).toBeVisible();
    test.fail(
      true,
      'gap: dedupeOutcome is a result field and the journal prints its dedupe line after the fact; no remedy card stamps a claim, so a second claim is neither blocked nor explained (report; gate 9 passes - repair, shop, drying, disposal and insurance keys are all once-only)',
    );
    await expect(office.getByText(/second claim/i).first()).toBeVisible();
  });

  test('Only the real gate clears; other holds remain with their countdowns.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(office.getByText('Recovery sources')).toBeVisible();
    test.fail(
      true,
      'gap: no surface shows a cure clearing one gate while another hold stays with its own countdown; the sale gate is one banner and the recovery panel lists sources only (report; gate 4 passes - a treated herd blocks product lots without lineage while the scoped animals stay blocked by their own withdrawal)',
    );
    await expect(office.getByText(/gate that still blocks/i).first()).toBeVisible();
  });

  test('No remedy restores full premium value for free.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Auction check' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the auction check lists dependent orders and fields only - no quote, no deduction reasons - and nothing states that a repair leaves residual wear that still prices (report; F11-01: repair at condition 0 posts repairs 1c / cash 1c, then withRecomputedResale revalues the machine at the full-condition basis)',
    );
    await expect(office.getByText(/residual wear/i).first()).toBeVisible();
  });

  test('The residue NAV credit never exceeds its bucket cap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown shows asset and liability bucket totals with a residual, but no residue bucket value or cap, so the cap cannot be checked (report; gate 3 bounds the per-lot residue NAV at ±100/−500 and the bucket at RESIDUE_NAV_BUCKET_CAP_CENTS = 10,000)',
    );
    await expect(office.getByText(/bucket cap/i).first()).toBeVisible();
  });

  test("Remedy fields are pickers over the farm's animals, machines and lots; no entity id is typed.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Machines are picked from a real list...
    await expect(
      office.getByRole('button', { name: /^Select machine / }).first(),
    ).toBeVisible();
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: there is no shared remedy form - each desk keeps its own fragments and no animal or lot picker exists beside the machine list',
    );
    await expect(office.getByLabel(/remedy/i).first()).toBeVisible();
  });

  test("The remedy card shows quote, expected gain and residual in the damage's own units before confirm, and the receipt shows the actual gain and residual.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair.getByText(/Parts|No repair quote reported/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the quote is parts, labour, total and days; there is no before -> after condition and no receipt reporting actual gain or residual in the damage units (report; F11-01 makes the quote disagree with the restored value)',
    );
    await expect(office.getByText(/before → after|before -> after/i).first()).toBeVisible();
  });

  test('A remedy that cannot clear the blocking gate is disabled with its reason visible, and the clearing remedy is named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided machine care' }).click();
    await expect(office.getByText('Machine care')).toBeVisible();
    test.fail(
      true,
      'gap: the care wizard offers one operation at a time with no comparison, so no remedy is marked as unable to clear the hold and no clearing remedy is named',
    );
    await expect(
      office.getByRole('button', { name: /will not clear the hold/i }),
    ).toBeVisible();
  });

  test("A second claim is disabled with the first claim's day and receipt on its face.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(office.getByText('Recovery sources')).toBeVisible();
    test.fail(
      true,
      'gap: no claim control exists, so a second claim is neither disabled nor accompanied by the first claim day and receipt',
    );
    await expect(office.getByText(/already claimed/i).first()).toBeVisible();
  });

  test('The Recovery tab fits 360 px without horizontal overflow; axe reports no serious or critical violations with the vet dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(office.getByText('Recovery sources')).toBeVisible();
    // The only Recovery tab that exists must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the only Recovery tab is on the Settlement desk; no entity drawer has one and no vet dialog can be opened from it',
    );
    await expect(page.getByRole('dialog', { name: /vet/i })).toBeVisible();
  });
});
