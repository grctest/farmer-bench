import type { Page } from '@playwright/test';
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
 * Mineral mix and species safety - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Minerals` card in the feed barn; a species
 * badge on each product; a `Copper warning` dialog at the trough; a withdrawal
 * badge on the sheep group; a `Sale blocked` line in the sale dialog.
 *
 * Analysis (Partially supported): the animals desk already publishes an honest
 * read-only copper projection with species sensitivity, dose against the toxic
 * threshold, withdrawal and a sale gate, and the engine models dose-dependent
 * sheep poisoning, but there is no trough dialog that stops the wrong bucket,
 * no explained copper warning before feeding, no recovery card, and the expert
 * form's only override is a raw boolean.
 *
 * Results (prompt_results/entity-readiness/input/mineral-mix-species-safety):
 * partially ready; overall Partially functional, economics Not evidenced;
 * findings 0 critical, 0 high, 2 medium (MIN-01, MIN-02), 1 low (MIN-03).
 */
const prompt = loadPrompt('plan-prompt/input-11-mineral-mix-species-safety.md');

/** Open the first herd page on the Health tab, where mineral safety lives. */
async function mineralSafety(page: Page): Promise<void> {
  await startFarm(page);
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: 'Health' }).click();
  await expect(
    office.getByRole('region', { name: 'Mineral safety' }),
  ).toBeVisible();
  // The projection is explicitly read-only and consumes nothing.
  await expect(office.getByText(/Read-only engine projection/)).toBeVisible();
  await expect(office.getByText(/no mineral lot is consumed here/)).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why sheep cannot have cattle mineral.', async ({
    page,
  }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the mineral panel shows a species badge and a copper projection but never explains why a copper-sensitive species cannot have cattle mineral',
    );
    await expect(
      office.getByText(/copper.*sheep|sheep.*copper/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The species mismatch is refused or warned before any feed is consumed.', async ({
    page,
  }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: MIN-01 - the panel is read-only, so no species mismatch is ever refused or warned; and the two engine paths disagree - `feed` refuses COPPER_TOXICITY while `minerals` books the poisoning, and the minerals action re-applies the same-day copper dose because it never checks or writes the dose stamp',
    );
    await expect(office.getByText(/species mismatch/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Toxicity produces a visible health effect and a withdrawal that blocks sales.', async ({
    page,
  }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Withdrawal clocks', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('No withdrawal clocks reported.')).toBeVisible();
    test.fail(
      true,
      'gap: MIN-02 - no toxicity can be produced from the UI, so no visible health effect is tied to a copper overdose and no withdrawal starts; copper deaths drop herd head and value without the shared livestock write-off entry, leaving the ledger overstated',
    );
    await expect(office.getByText(/health effect/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The withdrawal countdown is visible on both the herd and the sale dialog.', async ({
    page,
  }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Withdrawal clocks', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the withdrawal block is empty in the opening and the sale dialog repeats no copper withdrawal countdown',
    );
    await expect(office.getByText(/day\(s\) left/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The sheep mineral recovers the deficiency without a second toxicity charge.', async ({
    page,
  }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Mineral safety', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MIN-01 - no mineral can be fed, so neither deficiency recovery nor a single toxicity charge can be observed - the recommended product prints as a raw id, and a repeated minerals call re-applies the dose and vet bill',
    );
    await expect(office.getByText(/deficiency cleared/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rejections are specific and non-destructive.', async ({ page }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: no mineral feed action exists to reject - the panel is a read-only projection with no next step',
    );
    await expect(office.getByText(/refused/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, JSON, product or group id appears on the mineral surface; groups and products are chosen by name with species and copper content.', async ({
    page,
  }) => {
    await mineralSafety(page);
    test.fail(
      true,
      'gap: MIN-03 - the mineral surface is a read-only line table with no product or group chooser naming species and copper content, and the Use-instead product prints as an id; copper composition and species scope live only in the engine catalog',
    );
    await expect(
      page.getByRole('combobox', { name: /Mineral/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The dose is bounded, unit-labelled and defaulted, and a copper level that has not been measured reads `not measured`, never zero or a safe mid-gauge.', async ({
    page,
  }) => {
    await mineralSafety(page);
    test.fail(
      true,
      'gap: no dose control exists, and an unmeasured copper level is omitted from the rows (or a `none` band) rather than reading not measured',
    );
    await expect(page.getByText(/not measured/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The trough dialog shows species match, copper against the limit, health effect and withdrawal days before feeding, and a safe feed ends in a receipt.', async ({
    page,
  }) => {
    await mineralSafety(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Mineral safety', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no trough dialog; species match, copper against the limit, health effect and withdrawal days are never shown before a feed',
    );
    await expect(page.getByRole('dialog', { name: /trough/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The mismatch refuses by default with the safe choice primary and any override behind a reasoned confirm; a test names that path.', async ({
    page,
  }) => {
    await mineralSafety(page);
    test.fail(
      true,
      'gap: MIN-01 - no feed form exists, so there is no default refusal, safe primary choice or reasoned override - only a raw allowHazard boolean, and the minerals path bypasses the once-per-day dose stamp',
    );
    await expect(
      page.getByRole('button', { name: /Use sheep mineral|safe (choice|mineral)/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('At 360 px the warning dialog has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await mineralSafety(page);
    test.fail(
      true,
      'gap: no copper-warning dialog exists; only the herd page inside the office dialog can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('alertdialog', { name: /copper/i })).toBeVisible({
      timeout: 2_000,
    });
  });
});
