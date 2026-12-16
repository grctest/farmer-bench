import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Conservation-lease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Land desk with an Enterprises tab; a
 * parcel card with enrolled acres; an enrollment dialog; a duty calendar; a
 * clawback preview; a termination dialog; a payment history; an
 * opportunity-cost comparison; suggestion cards and journal/inbox lines.
 *
 * Analysis (Partially supported): the Land desk lists parcels, lease files,
 * easement records and land deadlines with a guided lease-renewal wizard, and
 * the engine already projects enrollments, duties, bands, clawback previews
 * and enrolled-versus-croppable acres, but the Land-enterprise slice is only
 * read as a KPI count, there is no Enterprises tab, duty calendar, clawback
 * preview, termination flow or payment history, and honoring a duty is only
 * reachable as a raw tool.
 *
 * Results (prompt_results/agent-readiness-v6/conservation-lease-farmer):
 * partially functional; findings 1 critical, 1 high, 0 medium, 4 low - the
 * enroll -> terminate -> re-enroll cycle mints cash (CL-1), enrolled acres
 * remain croppable on partial enrollment (CL-2), an expired easement blocks
 * until the Night sweep (CL-3), the duty notice uses a dynamic code (CL-4) and
 * there is no opportunity-cost readout (CL-5); the prior NAV finding is
 * re-derived to documentation drift.
 */
const prompt = loadPrompt('scenario-prompts/78-conservation-lease-farmer.md');

/** The farm office with the Land desk open. */
async function landDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Land');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The enrollment dialog states the payment, the restricted acres, the duties and the clawback before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the enrollment dialog is a generic form - kind options, a free field choice and a bare acres number - with no payment band, restriction summary, duty dates or clawback terms before Confirm (the engine publishes easement 6,500 c/ac, duty day 120, and hunting lease 2,500 c/ac, duty day 90, both with a 0.2 early-exit clawback)',
    );
    await expect(office.getByRole('dialog', { name: /enroll/i })).toBeVisible();
    await expect(office.getByText(/restricted acres/i).first()).toBeVisible();
  });

  test('A conservation easement stops cropping on the enrolled acres and a hunting lease does not.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The Easements table is real, but it only lists encumbrances.
    await expect(office.getByText('Easements').first()).toBeVisible();
    test.fail(
      true,
      'gap: CL-2 (High) - there is no enrollment to compare kinds; the easement rows show kind, acres, width and obligations but never "these acres stopped cropping", the hunting-lease exception is not stated, and partial enrolled acres remain plantable and harvestable while the field still collects rent',
    );
    await expect(office.getByText(/no cropping/i).first()).toBeVisible();
    await expect(office.getByText(/hunting lease/i).first()).toBeVisible();
  });

  test('Every duty has a due date, an acknowledgement state and a consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The desk lists lease obligations as deadline lines.
    await expect(office.getByText('Lease obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 detects breaches at Night and books the clawback, but lease obligations are deadline lines only - no acknowledgement state and no consequence of a miss; honour_land_enterprise_duty is a registry tool with no calendar row, and its notice code is a dynamic string (CL-4)',
    );
    await expect(office.getByText(/acknowledg/i).first()).toBeVisible();
  });

  test('Termination previews the clawback and the cash available.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: CL-1/CL-3 (Critical/Low) - there is no termination dialog; terminate_land_enterprise is a tool, the projected 20% clawback is never shown with the cash available before the act, a terminated field can be re-enrolled in the same year for another full payment, and an expired easement keeps blocking until the Night sweep',
    );
    await expect(office.getByText(/clawback/i).first()).toBeVisible();
  });

  test('The payment appears once in cash and NAV, and the history says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the payment posts to cash once per enrollment (once-key land-payment:<id>) and the NAV memo bucket is excluded from the total, but there is no payment history and no NAV attribution line - the land-enterprise KPI shows an enrollment count only',
    );
    await expect(
      office.getByRole('region', { name: /payment history/i }),
    ).toBeVisible();
    await expect(office.getByText(/counted once/i).first()).toBeVisible();
  });

  test('The opportunity-cost comparison labels its crop estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: CL-5 (Low) - there is no opportunity-cost comparison of the annual payment against the crop contribution of the same acres; no engine helper joins the band with foregone crop margin',
    );
    await expect(office.getByText(/crop contribution/i).first()).toBeVisible();
  });

  test('Any value the engine does not publish - a future payment, a NAV attribution - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: future payment and NAV attribution have no surface at all, and absent money values are defaulted to 0 in the desk builder, so an honest unavailable state cannot be shown (the payment is already in cash, not a receivable)',
    );
    await expect(office.getByText(/not published|unavailable/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or enterprise id appears on the enrollment dialog; kinds and fields are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment dialog with labelled kind and field choices - the kind picker and field picker exist only inside the generic action form, which also prints LAND-<kind>-<year>-<sequence> ids',
    );
    await expect(
      office.getByRole('combobox', { name: /kind/i }),
    ).toBeVisible();
  });

  test('Acres is a bounded whole number with its unit and default, and the annual payment updates from it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: acres is a plain number with min 1 and no maximum from the field (the engine does bound it by field.acres and rounds to 2 decimals), and no live annual payment exists beside it',
    );
    await expect(office.getByRole('slider', { name: /acres/i })).toBeVisible();
  });

  test('An ineligible kind is disabled with its reason, and a missing payment band reads "not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no kind picker, so no kind can be disabled with a reason (an unknown kind returns UNKNOWN_PRODUCT with validKinds and bands); absent payment bands are filled with 0 by the desk builder, so a missing band reads $0',
    );
    await expect(office.getByText(/band not published/i).first()).toBeVisible();
  });

  test('The review shows payment, restricted acres, duties, clawback and foregone crop before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment review stage and no in-dialog receipt (seal, field, acres, annual payment, restriction, duty dates) restating payment, restricted acres, duties, clawback and foregone crop',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px both dialogs have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the parcel card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment or termination dialog to measure at 360 px, axe-scan, or close with Escape and focus return to a parcel card',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /enrollment/i }),
    ).toBeVisible();
  });
});
