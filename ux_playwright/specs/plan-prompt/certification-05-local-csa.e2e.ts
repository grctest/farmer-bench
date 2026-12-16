import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Local CSA certification - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Sell local" card when the market first
 * opens, a buyer-match step that explains requiring outlets, and a records
 * reminder.
 *
 * Analysis (Partially supported): Local CSA appears as a row in the
 * Certification desk's credentials table with its 12% premium, 800¢/acre fee,
 * 10% audit chance and one-record requirement, and the engine correctly gates
 * the premium on the buyer's requires_certification declaration, but the client
 * never shows which buyer requires the certification, has no buyer directory
 * badge or filter, no CSA card, records drawer or audit panel, and the premium
 * is only visible inside a sale result.
 *
 * Results (prompt_results/entity-readiness/certification/local-csa): partially
 * functional; findings 0 critical, 0 high, 2 medium, 4 low - the premium is
 * correctly gated at the one outlet that declares `requires_certification:
 * local_csa` (the food hub), but proration divides enrolled acres by sale units
 * and collapses 12% (LC-01), the field-history corroboration branch is dead
 * (LC-02), a boolean outlet fallback over-matches (LC-03), the sales view
 * under-reports expected records (LC-04), `expiresAt` has no writer (LC-05) and
 * NAV double-counts the fee (LC-06).
 */
const prompt = loadPrompt('plan-prompt/certification-05-local-csa.md');

/** Open the Certification desk's hub. */
async function hub(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Certification programs')).toBeVisible();
  return office;
}

/** Open the Market desk's buyer board. */
async function buyers(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Buyers & elevator')).toBeVisible();
  return office;
}

/**
 * Open the manual Apply for certification form from the tool index - the only
 * form that can start an application today.
 */
async function applyForm(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index
    .getByRole('textbox', { name: 'Search tools' })
    .fill('Apply for certification');
  const entry = index
    .locator('ul button')
    .filter({ hasText: 'Apply for certification' })
    .first();
  await expect(entry).toBeVisible();
  await entry.click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can identify which buyers require certification and pay the local CSA premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await buyers(page);
    // The buyer board is real, but it lists standing only...
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: no client component reads requires_certification - the buyer board shows standing, not which outlet requires Local CSA or what premium it pays; the catalog declares it only on the food hub, and `get_market_channels` already publishes it with a live certified flag',
    );
    await expect(office.getByText(/Requires Local CSA/)).toBeVisible();
  });

  test('The 12% premium appears only on eligible sales, with a reason when it does not.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pre-sale premium preview; the withheld reason exists only in the sale result, after the player has committed; LC-01 also means the paid share is 12% x min(1, acres/units), e.g. 0.48% on 2,500 units from 100 acres',
    );
    await expect(office.getByText(/Local CSA premium 12%/)).toBeVisible();
  });

  test('The fee and obligations are shown before applying.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    await expect(
      action.getByRole('combobox', { name: /certification/i }),
    ).toContainText('Local / CSA');
    test.fail(
      true,
      'gap: neither the wizard nor the form mentions the outlet restriction, and no fee total is computed before Apply; the engine charges 800¢ x acres once and the food hub refuses a sale without an active local_csa (CERTIFICATION_REQUIRED)',
    );
    await expect(action.getByText(/requiring outlet|requires certification/i)).toBeVisible();
  });

  test('Records with evidence gate the premium and explain what is missing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no records drawer or record form - the desk shows a count cell only, and a missing record never names itself before a sale; LC-02 makes the field-history corroboration branch dead',
    );
    await expect(office.getByText(/missing record/i).first()).toBeVisible();
  });

  test('Audit and suspension are persistent and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Related deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: no audit window, result or persistent suspension banner with a recovery path is rendered; the audit is seeded, suspends for 365 days, fines 50,000 c when it catches an incomplete claim, and reinstate_certification is the paid recovery. LC-05 leaves the expiry alert unreachable',
    );
    await expect(office.getByText(/Suspension/)).toBeVisible();
  });

  test('An unknown outlet requirement is treated as not eligible, never optimistically.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await buyers(page);
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: the engine treats an unresolved outlet as no match, but the client shows no requirement at all, so "not eligible - requirement unknown" cannot be read anywhere; LC-03 also leaves a boolean fallback that would match any outlet',
    );
    await expect(office.getByText(/requirement unknown/)).toBeVisible();
  });

  test('Duplicate applications never charge twice.', async ({ page }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard does not disable Apply for an existing application, and the ALREADY_ENROLLED copy points at the Programs desk rather than the existing certification; the engine guard names the existing application and charges nothing',
    );
    await expect(office.getByText(/already in transition/)).toBeVisible();
  });

  test('Buyer selection is a picker with requirement badges, a labelled filter and a result count; acres are bounded, whole and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    await expect(
      action.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the apply form has a bare acres number (min 0, no max, no step, no default), and the buyer board has no requirement badges, filter or result count; acres are only bounded by total field acres',
    );
    await expect(
      action.getByRole('checkbox', { name: /Pays local CSA premium/ }),
    ).toBeVisible();
  });

  test('Apply and every sale end in an in-dialog receipt, and the sale receipt keeps base price and the 12% line separate.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt has no CSA content (buyer count, dated status), and no sale receipt separates base price from the 12% line; LC-04 also under-reports expected records in the sales view',
    );
    await expect(action.getByText(/buyers currently require/)).toBeVisible();
  });

  test('At 360 px the buyer directory does not overflow horizontally, and axe is clean with the application dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await applyForm(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no buyer directory with badges and no CSA application dialog, so their 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: /Buyer directory/ }),
    ).toBeVisible();
  });

  test("A test names the rule that a buyer's requirement, not the badge alone, decides the premium.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await buyers(page);
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: the requirement is never shown, so the rule "requirement decides the premium" cannot be exercised: no requiring buyer is distinguished from a non-requiring one; the engine compares the definition id to the outlet certification',
    );
    await expect(office.getByText(/does not require certification/)).toBeVisible();
  });

  test('A non-requiring or unresolved buyer shows an explicit no-premium reason - never an optimistic or absent line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await buyers(page);
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: buyer rows carry no requirement and no premium line, so a non-requiring or unresolved buyer shows nothing rather than an explicit reason; the engine withholds the premium when the outlet does not require the certification',
    );
    await expect(
      office.getByText(/does not require certification/),
    ).toBeVisible();
    await expect(office.getByText(/requirement unknown/)).toBeVisible();
  });
});
