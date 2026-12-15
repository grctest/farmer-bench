import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Skid loader - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Structures card with condition bars and a
 * "Repair" suggestion when a bin or shed drops, plus a Loader card in Holdings.
 *
 * Analysis (Partially supported): the loader bay makes attachments a real
 * mounted state and the Storage desk surfaces structure condition with a repair
 * action, but there is no construct job in Guided Farm, no job preview naming
 * the required attachment, and no structure resale or spoilage multiplier, so
 * the "repair the bin before the grain spoils" loop is only half visible.
 */
const prompt = loadPrompt('plan-prompt/equipment-09-skid-loader.md');

async function openShop(page: Page) {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog');
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button').filter({ hasText: 'Skid loader' }).first().click();
  return shop;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can repair a structure with the loader without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Structures publish their condition, but no loader is bound to a job.
    await expect(office.getByText(/Condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no construct job exists in Guided Farm - start_work_order operation=construct is a Manual-only specialist form, so no loader is ever bound to a structure repair',
    );
    await expect(office.getByText(/loader hours/i).first()).toBeVisible();
  });

  test('Attachment state is required and visible.', async ({ page }) => {
    await startFarm(page);
    // The loader can be bought, with no lead, but nothing owns one yet.
    const shop = await openShop(page);
    const row = shop
      .locator('ul button')
      .filter({ hasText: 'Skid loader' })
      .first();
    await expect(row).toContainText(/available now/);
    test.fail(
      true,
      'gap: no loader is in the starting fleet, so attachment state (bucket, blade or forks) is shown nowhere - and even when owned the slots are hardcoded words, not job-fit names',
    );
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('region', { name: /Loader bay for/ }).first(),
    ).toBeVisible();
  });

  test('Structure condition, resale and spoilage consequences update visibly after repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: condition is shown, but resale and the spoilage multiplier are not published on the structure view, so neither can update after a repair',
    );
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Repairing the loader and repairing a structure are clearly different actions.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no "Repair loader" verb to contrast with "Repair structure" - both read as "Repair", one in Equipment and one in Storage, with no cross-link',
    );
    await expect(
      office.getByRole('button', { name: /Repair loader/ }),
    ).toBeVisible();
  });

  test('Grounded or under-resourced jobs are blocked with a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: no construct job can be attempted, so no grounded or under-resourced block with a one-click next step ("Switch to forks", buy materials, wait forecast) is shown',
    );
    await expect(page.getByText(/missing .* materials|site frozen/i).first()).toBeVisible();
  });

  test('Auction preview shows net cash and NAV.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Select machine Utility tractor/ })
      .click();
    await expect(office.getByText('Resale value')).toBeVisible();
    test.fail(
      true,
      'gap: the auction check lists dependants only - no hammer estimate, commission, transport, lien, net cash or NAV delta is previewed for the loader',
    );
    await expect(page.getByText(/hammer|net after commission/i).first()).toBeVisible();
  });

  test('Loader and structure state persist across save and year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: there is no year-boundary review that re-reads a loader or structure, so persistence across a save and a year cannot be shown in the UI',
    );
    await expect(
      page.getByText(/year-end (NAV )?review|season recap/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears; attachments are named by job fit and the structure is a labelled card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: the machine list prints raw ids beside names and no attachment is named by job fit - the loader bay does not even exist without an owned loader',
    );
    await expect(office.getByText(/Forks - for structure repair/)).toHaveCount(1);
    await office.getByRole('button', { name: 'Storage', exact: true }).click();
    await expect(office.getByText(/Enabling tool/).first()).toBeVisible();
  });

  test('The job preview shows hours, fuel, materials and expected condition gain before confirming, with estimates labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: no construct job preview exists with hours, fuel, wear, materials or expected condition gain',
    );
    await expect(page.getByText(/expected condition gain/i).first()).toBeVisible();
  });

  test('A missing condition or resale value is stated as not published, never drawn as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already uses the "Not published" convention for some fields.
    await expect(office.getByText(/Not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: condition and resale are not projected at all, so a missing reading can never be stated - the structure view has no resale field and no hatched bar',
    );
    await expect(
      office.getByText(/condition.*not published|resale.*not published/i).first(),
    ).toBeVisible();
  });

  test('A blocked Repair shows its reason in the row, and the repair ends in a receipt pairing condition gained with spoilage change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no Repair row is ever blocked with a reason, and the generic repair receipt never pairs condition gained with a spoilage change',
    );
    await expect(page.getByText(/condition gained|spoilage change/i).first()).toBeVisible();
  });

  test('At 360 px the structure cards have no horizontal overflow and axe is clean in both repair dialogs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no structure repair dialog exists; the Equipment desk itself is the only dialog to check',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /repair/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
