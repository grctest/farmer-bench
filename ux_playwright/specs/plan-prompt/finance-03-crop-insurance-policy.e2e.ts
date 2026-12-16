import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Crop insurance policy - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance card "Crop insurance"; Plan-queue
 * chore "Insure corn"; field quick action "File a claim"; Inbox deadline
 * reminders and claim updates; journal; suggestion "Acreage report due in 5
 * days".
 *
 * Analysis (Partially supported): the Money desk lists policies with coverage,
 * premium, deductible, expiry and claim status, a detail drawer, a claim wizard
 * and the full deadline calendar, and the engine really enforces the three RMA
 * deadlines with enroll, acreage report, loss report, prevented-planting and
 * appeal tools; but there is no policy purchase dialog with coverage-versus-
 * premium and exclusions, the deadline rail shows only the premium, the
 * indemnity formula is never shown, and the "Guided claim" wizard cannot
 * actually reach report_crop_loss.
 *
 * Results (prompt_results/entity-readiness/finance/crop-insurance-policy):
 * partially functional - 1 medium (CI-1), 1 low (CI-2), 0 high; enrollment,
 * APH-based premium, Night premium billing, the day 74/196/227/344 deadlines,
 * coverage-voiding filings and year-end settlement are live, but the indemnity
 * yield denominator can double-count acres (CI-1) and the indemnity price is a
 * static catalog value (CI-2).
 */
const prompt = loadPrompt('plan-prompt/finance-03-crop-insurance-policy.md');

/** Open the Money desk and wait for the policy panel. */
async function money(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Policies' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, report, claim and read the settlement without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('button', { name: 'Guided claim' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a guided claim wizard exists, but no policy can be bought or acreage reported, and no settlement can be read',
    );
    await expect(
      office.getByRole('region', { name: 'Policy purchase' }),
    ).toBeVisible();
  });

  test('The three deadlines are shown from the live policy and can be acted on.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText('No policy records reported.')).toBeVisible();
    test.fail(
      true,
      'gap: no policy exists on a fresh farm, only the premium is an obligation, and no deadline rail shows the three live dates with actions (results: the live RMA deadlines are sales closing 74, acreage report 196 and premium due 227, Dec-10 cutoff 344)',
    );
    await expect(
      office.getByRole('region', { name: 'Deadline rail' }),
    ).toBeVisible();
  });

  test('Coverage, premium and exclusions are clear before buying.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('button', { name: 'Guided claim' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no purchase dialog compares coverage with premium or lists exclusions before buying - enroll_insurance is a specialist form with no dry run',
    );
    await expect(office.getByText(/exclusions/i)).toBeVisible();
  });

  test('Prevented planting is a separate, explained path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Policies' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard offers no prevented-planting path and the crop-calibrated factor (55/60%) is never explained',
    );
    await expect(office.getByText(/55% of coverage/i)).toBeVisible();
  });

  test('The indemnity math is visible at settlement.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('button', { name: 'Guided claim' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement calculation (expected production × price × coverage − actual) is rendered - the drawer shows one estimate line (results: CI-1 Medium - the yield denominator sums harvest-log acres and standing acres, so a field can be counted twice)',
    );
    await expect(office.getByText(/indemnity calculation/i)).toBeVisible();
  });

  test('Denials are explained and appealable.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('button', { name: 'Guided claim' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no denial reason or appeal path is rendered for any policy - the appeal tool has no curated action',
    );
    await expect(office.getByText(/grounds for appeal/i)).toBeVisible();
  });

  test('Premium billing and indemnity receipts post once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Policies' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no premium billing or indemnity receipt exists to post once - the premium is a term with no Pay verb or paid state (results stage 4: billing and settlement are once-stamped in the Night pass)',
    );
    await expect(
      office.getByRole('region', { name: 'Premium receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the policy year.', async ({ page }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a policy year - insurance tools have no trace domain',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the policy card, deadline rail or claim wizard; the policy is named by crop and coverage level.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await office.getByRole('button', { name: 'Guided claim' }).click();
    await expect(office.getByText('Insurance claim')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard has no policy to name and no surface names a policy by crop and coverage level - the drawer title is "Policy detail · <id>"',
    );
    await expect(
      office.getByText(/named by crop and coverage level/i),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (acres, $, %, days), and the premium is read-only from the policy.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no acreage field or read-only premium is displayed to bound or label (results: coverage is restricted to 65/75/80/85 and caller aph/price/rate/subsidy are echoed as ignored)',
    );
    await unitsOnNumbers(page);
    await expect(
      page.getByRole('dialog').getByText(/read-only from the policy/i),
    ).toBeVisible();
  });

  test('The three live deadlines show dates and one-click actions, and buying shows coverage against premium before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Policies' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no deadline rows with dates and actions exist, and no purchase preview shows coverage against premium',
    );
    await expect(
      office.getByRole('region', { name: 'Deadline rail' }),
    ).toBeVisible();
  });

  test('The claim wizard ends in a receipt with the indemnity math labelled estimate → settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await office.getByRole('button', { name: 'Guided claim' }).click();
    await expect(office.getByText('Insurance claim')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard cannot settle a claim (it cannot even reach report_crop_loss), and no receipt labels the indemnity estimate → settled (results: CI-2 Low - the indemnity price never reads the run market)',
    );
    await expect(office.getByText(/estimate → settled/)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await office.getByRole('button', { name: 'Guided claim' }).click();
    await expect(office.getByText('Insurance claim')).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard has no policy and no settlement step, so its full 360 px and axe state cannot be exercised',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Claim receipt' }),
    ).toBeVisible();
  });

  test('A test names the prevented-planting 55% path and the lapsed-deadline recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Policies' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither the prevented-planting path nor a lapsed-deadline recovery is surfaced (results stage 2: a missed sales-closing deadline returns DEADLINE_PASSED and writes nothing)',
    );
    await expect(office.getByText(/coverage lapsed/i)).toBeVisible();
  });
});
