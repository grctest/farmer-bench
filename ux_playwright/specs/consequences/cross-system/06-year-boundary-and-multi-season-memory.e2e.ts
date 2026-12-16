import type { Page } from '@playwright/test';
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
 * Year boundary and multi-season memory - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Year-end summary, the New Year briefing,
 * the Journal, the Records carryover filter, the field history tab, the
 * perennial block card and the buyer standing card.
 *
 * Analysis (Partially supported): the Finance desk reopens an itemized
 * carryover ledger with a NAV delta table, the Work Orders and Integrity desks
 * surface paused orders, and a season recap exists at season end; but there is
 * no New Year briefing, no source-year attribution, no carried-versus-advisory
 * split and no per-item enabling action, and the carryover record is a
 * bounded, silently truncated engine blob.
 *
 * Results (prompt_results/consequences/cross-system/06-year-boundary-and-multi-season-memory):
 * gates 10/10 pass; findings 3 low (F1..F3), no medium or high.
 */
const prompt = loadPrompt('consequences/cross-system/06-year-boundary-and-multi-season-memory.md');

/** The Money desk, which already reports carryover and its NAV buckets. */
async function money(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText(/carryover/i).first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every carried item names its source year, current effect and enabling action.', async ({
    page,
  }) => {
    const office = await money(page);
    await expect(
      office.getByText(/No carryover is reported yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: rows are labelled by path only ("Money · Loan · Principal") - no source year, source record id, current effect or enabling action is carried',
    );
    await expect(office.getByText(/carried from year/i)).toBeVisible();
    await expect(office.getByText(/enabling action|next action/i).first()).toBeVisible();
  });

  test('Advisory projections are visually and verbally distinct from persisted damage.', async ({
    page,
  }) => {
    const office = await money(page);
    test.fail(
      true,
      'gap: no projection chip or "does not change your farm" note separates advisory rows from persisted ones - rows are grouped only as money/count/state/other',
    );
    await expect(office.getByText(/projection/i)).toBeVisible();
    await expect(office.getByText(/does not change your farm/i)).toBeVisible();
  });

  test('No carried field resets silently at day 365.', async ({ page }) => {
    const office = await money(page);
    await office.getByRole('button', { name: 'Integrity', exact: true }).click();
    const integrity = office;
    // The Integrity panel is the best-attributed carryover surface today.
    await expect(
      integrity.getByRole('heading', { name: 'Year-boundary carry-over' }),
    ).toBeVisible();
    await expect(integrity.getByText(/Day basis:/)).toBeVisible();
    test.fail(
      true,
      'gap: desks.carryover is flattened to depth 6 and 40 rows and then silently stops with no truncated flag, so a dropped field is invisible - gate 5 found no silent reset in source, but F3 shows a notice without yearIndex is defaulted differently by different readers',
    );
    await expect(office.getByText(/carried from year \d+/i)).toBeVisible();
    await expect(integrity.getByText(/truncated|dropped/i)).toBeVisible();
  });

  test('The closing and opening NAV reconcile on one basis.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/NAV/).first()).toBeVisible();
    await expect(office.getByText(/Settled/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the "Opening change" table compares two finance projections from the same observation - a projection cross-check, not a closing-to-opening reconciliation with bucket deltas linked to records',
    );
    await expect(office.getByText(/opening nav|closing nav/i)).toBeVisible();
    await expect(office.getByText(/bucket|delta/i).first()).toBeVisible();
  });

  test('A carried obligation posts once, with no duplicate charge.', async ({
    page,
  }) => {
    const office = await money(page);
    test.fail(
      true,
      'gap: no payable row shows a once-only boundary posting or a duplicate-charge guard, and no interest-saved preview exists - gate 9 confirms postUncoveredObligation posts once per year through the once-keyed ledger',
    );
    await expect(office.getByText(/already charged|posts once/i)).toBeVisible();
    await expect(office.getByText(/interest/i).first()).toBeVisible();
  });

  test('A carried hold or quarantine still refuses a sale in the new year.', async ({
    page,
  }) => {
    const office = await money(page);
    test.fail(
      true,
      'gap: the briefing shows no carried hold or quarantine and no refused outlet - there is no carried-hold banner anywhere, although gate 8 confirms a carried disease, withdrawal or hold still blocks the sale gate',
    );
    await expect(office.getByText(/quarantine|withdrawal/i)).toBeVisible();
  });

  test('The briefing filters by section, source year and carried versus advisory without hiding a hold or a payable.', async ({
    page,
  }) => {
    const office = await money(page);
    test.fail(
      true,
      'gap: there is no New Year briefing and no section, source-year or carried-versus-advisory filter - the Records dialog filters by search and kind only',
    );
    await expect(
      office.getByRole('combobox', { name: /section|source year/i }),
    ).toBeVisible();
    await expect(office.getByText(/carried|advisory/i).first()).toBeVisible();
  });

  test('A payment amount is bounded to the outstanding principal, defaults to the full balance and shows the interest saved before confirm.', async ({
    page,
  }) => {
    const office = await money(page);
    test.fail(
      true,
      'gap: no payable payment dialog previews the interest saved or bounds the amount to the principal - obligations are a flat deadline row list',
    );
    await expect(office.getByText(/interest saved/i)).toBeVisible();
    await expect(office.getByLabel(/amount/i).first()).toBeVisible();
  });

  test('Every pre-boundary fix dialog shows current value, cost, expected reduction and residual carry before confirm, and its receipt repeats them.', async ({
    page,
  }) => {
    const office = await money(page);
    test.fail(
      true,
      'gap: no rip, prune, treat, pay or renew dialog is offered with current value, cost, expected reduction and residual carry',
    );
    await expect(office.getByText(/residual carry/i)).toBeVisible();
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });

  test('The New Year briefing has no horizontal overflow at 360 px and every row action is a 44 px target.', async ({
    page,
  }) => {
    await money(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no New Year briefing with row actions, so its 44 px targets cannot be verified',
    );
    await expect(page.getByText(/new year briefing/i)).toBeVisible();
  });

  test('Axe reports no serious or critical violations on the briefing and the payable wall.', async ({
    page,
  }) => {
    await money(page);
    await axeClean(page, { dialog: true });
  });
});
