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
 *
 * Results (prompt_results/entity-readiness/equipment/skid-loader): overall
 * Partially functional; technical support partially supported and economic
 * result not established; stages 1 and 3-7 and 9-11 fully functional, 2 and 8
 * partially functional and 12 not verifiable; findings 0 critical, 0 high, 1
 * medium, 3 low - configure accepts an unowned catalog attachment (SKL-F01),
 * the cold-season wear multiplier is 4 not 2 (SKL-F02) and there is no hard
 * six-exposure annual cap (SKL-F03).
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
      'gap: stage 9 Fully functional in the engine (repair_structure requires a completed construct order bound to a delivered, non-grounded loader; a full repair clears the linked bin/silo failure and its 0.25 spoilage step) but no construct job exists in Guided Farm - start_work_order operation=construct is a Manual-only specialist form, so no loader is ever bound to a structure repair',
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
      'gap: SKL-F01 (Medium; stage 2 Partially functional) - no loader is in the starting fleet, so attachment state is shown nowhere; even when owned, configure accepts any catalog attachment without owning it (bucket 150,000¢, blade 180,000¢, forks 165,000¢) and the slots are hardcoded words, not job-fit names',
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
      'gap: stage 9 Fully functional in the engine (condition and resale restored, linked failure cleared, the 0.25 spoilage step avoided) but the structure view publishes condition only - no resale and no spoilage multiplier, so neither can update after a repair',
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
      'gap: stage 7 Fully functional in the engine (repair_machine prices the loader; repair_structure prices a building and refuses without a completed construct order) but there is no "Repair loader" verb to contrast with "Repair structure" - both read as "Repair", one in Equipment and one in Storage, with no cross-link',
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
      'gap: stage 11 Fully functional in the engine (mismatched attachment, overload, grounded site and an incomplete construct job all refuse non-destructively with a named next tool) but no construct job can be attempted in the UI, so no block with a one-click next step ("Switch to forks", buy materials, wait forecast) is shown',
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
      'gap: stage 10 Fully functional in the engine (3% commission, 15,000¢ transport, reserve gate, lien gate, engine-derived hammer) but the auction check lists dependants only - no hammer estimate, commission, transport, lien, net cash or NAV delta is previewed for the loader',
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
      'gap: stage 12 source-verifies that machine fields and structure condition/resale persist across a year boundary, but there is no year-boundary review in the UI that re-reads a loader or structure, so persistence cannot be shown',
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
      'gap: SKL-F01 (Medium; stage 2 Partially functional) - the machine list prints raw ids beside names, the structure detail prints a raw enabling tool name, and no attachment is named by job fit - the loader bay does not even exist without an owned loader',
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
      'gap: stage 2 source-verifies the construct order stamps a published 10-point condition gain, but no construct job preview exists with hours, fuel, wear, materials or expected condition gain',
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
      'gap: stage 9 publishes condition but not resale, so a missing reading can never be stated - the structure view has no resale field and no hatched bar',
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
      'gap: stage 9 Fully functional in the engine (a partial repair leaves constructReady false and a second repair needs a new construct job) but no Repair row is ever blocked with a reason, and the generic repair receipt never pairs condition gained with a spoilage change',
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
