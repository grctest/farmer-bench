import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * EQIP cost-share - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Conservation card in the plan queue when a
 * practice is available; a three-step ribbon "Preapprove → Do the work → Get
 * paid"; a practice picker with estimated shares; a status tracker.
 *
 * Analysis (Partially supported): the engine can preapprove a field-and-
 * practice pair, refuse work done before approval, split eligible cost at the
 * published rate and post a lagged cost-share payment, but the dashboard has
 * no three-step ribbon, no practice planner with a share split, no status
 * tracker and no receipt that reconciles the promise with the payment.
 */
const prompt = loadPrompt('plan-prompt/program-08-eqip-cost-share.md');

/** Open the Farm Office on the Programs desk and its guided application. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Guided application' }),
  ).toBeVisible();
  return office;
}

/** Visible buttons shorter than the 44 px target the prompt promises. */
async function shortTargets(scope: Locator): Promise<number[]> {
  return scope.locator('button:visible').evaluateAll((buttons) =>
    buttons
      .map((button) => Math.round(button.getBoundingClientRect().height))
      .filter((height) => height > 0 && height < 44),
  );
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can pick a practice, see the share split and request preapproval without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByRole('heading', { name: 'Program application' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guided application wizard lists program records only - there is no EQIP practice picker and no cost-share split, and the 50% share lives engine-side (programs.ts:508, calibrated-finance.ts:371-374) with no player-facing line',
    );
    await expect(office.getByText(/Program \$/).first()).toBeVisible();
    await expect(office.getByText(/you pay|your share/i).first()).toBeVisible();
  });

  test('Starting the practice before approval is blocked with a clear explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no EQIP practice work order exists in the UI, so nothing is gated: a retroactive attempt is only explained by the PRACTICE_BEFORE_APPROVAL code sentence (language.ts:110) from the unguided tool',
    );
    await expect(office.getByText(/started before preapproval/i)).toBeVisible();
    await expect(
      office.getByText(/cannot pay for work already done/i),
    ).toBeVisible();
  });

  test('The CRP stacking conflict is surfaced and blocked.', async ({ page }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the preapproval tool reads CRP state for the conflict (programs.ts:1482-1485), but no EQIP planner runs the check, so no notice names the CRP parcels and year or offers another field',
    );
    await expect(
      office.getByText(/enrolled in CRP for the same practice year/i),
    ).toBeVisible();
  });

  test('The payment is derived from practice cost and published share, not from a typed amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Open deadlines/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no practice cost basis and no program share are shown anywhere - the share split is never rendered and no read-only amount line exists',
    );
    await expect(office.getByText(/program share/i).first()).toBeVisible();
    await expect(office.getByText(/\b50\b\s*%/).first()).toBeVisible();
  });

  test('The receipt reconciles promised and paid cost-share, and any difference is explained, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no EQIP payment receipt - the generic receipt prints up to four cents fields (action-dialog.tsx:883-975) with no promised share, settled share or discrepancy card',
    );
    await expect(office.getByText(/promised/i).first()).toBeVisible();
    await expect(office.getByText(/settled|paid share/i).first()).toBeVisible();
  });

  test('One payment posts after the lag and survives the year boundary and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Open deadlines/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no EQIP payment can be made in the guided UI, so its lag, its single posting and its NAV effect cannot be seen',
    );
    await expect(office.getByText(/reimbursement/i).first()).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
  });

  test('The application, work and payment history remain inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByRole('textbox', { name: 'Search program records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the program records list is generic - there is no EQIP-specific application detail with its work and payment history',
    );
    await expect(office.getByText(/payment history/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the EQIP surface; the split reads as dollars and a percentage in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    test.fail(
      true,
      'gap: "Applications on file" prints raw keys in mono (eqip_preapproval:0:hill-quarter:cover_crop) and "Next: <tool>" lines, and there is no EQIP split in dollars or percentage in words',
    );
    await expect(office.getByText(/eqip_preapproval:/)).toHaveCount(0);
    await plainLanguage(page);
    await expect(office.getByText(/Program \$/).first()).toBeVisible();
    await expect(office.getByText(/percent/i).first()).toBeVisible();
  });

  test('The review step shows practice, field, acres, cost basis, both shares, eligibility chips and the approval-first warning before submit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no EQIP preapproval review step exists, so none of the practice, field, acres, cost basis, shares, chips or the approval-first warning is restated',
    );
    await expect(office.getByText(/do not start/i)).toBeVisible();
    await expect(office.getByText(/estimated until/i)).toBeVisible();
  });

  test('Applying and payment each end in a receipt stage with a next step, in one shell with the planner, tracker and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk is one shell, but no EQIP receipt stage or tracker exists with a next step',
    );
    await expect(office.getByText(/view tracker/i)).toBeVisible();
  });

  test('The work order is never disabled without a visible reason; an unpublished cost reads "not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no EQIP work order is rendered at all, and no cost line carries a "not published" state instead of a zero',
    );
    await expect(
      office.getByText(/waiting on preapproval/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('At 360 px the EQIP page and planner have no horizontal overflow, targets are 44 px, axe is clean, and a test names the start-before-approval rejection.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no EQIP page or planner, no start-before-approval rejection to name, and the desk buttons measure below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByText(/cannot pay for work already done/i),
    ).toBeVisible();
    expect(await shortTargets(office)).toEqual([]);
  });
});
