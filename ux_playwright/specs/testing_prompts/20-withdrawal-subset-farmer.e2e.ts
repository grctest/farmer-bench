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
 * Withdrawal-subset farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd card with a withdrawal
 * badge), Health tab (countdown and treatment history), Sale wizard (animal
 * subset list and buyer picker), Movement certificate card, the standstill
 * banner on the Farm board, and the Journal.
 *
 * Analysis (Partially supported): the herd page already names the longest
 * withdrawal clock and the sale gate lists standstill, quarantine and
 * withdrawal in engine order with days remaining, but the animal subset is not
 * a surface at all, the per-animal ids the engine publishes on each clock are
 * thrown away, a herd with no published withdrawal field is shown as a green
 * "Treatment withdrawal: Clear", and the ignored clear flags appear only after
 * the call, never before it.
 *
 * Results (prompt_results/testing-readiness/withdrawal-subset-farmer): findings
 * 1 medium-high, 1 medium, 2 low-medium, 1 low - F1 an animalIds subset clears
 * individual withdrawal while milk is drawn herd-wide (medium-high); F2
 * individual withdrawals are invisible to the shared residue and movement
 * gates (medium); F3 no invariant backstops a withdrawal sale and F4 the
 * standstill evasion fine is deferred to a later sale (low-medium/low); F5 a
 * scoped movement does not record the moved animal ids (low).
 */
const prompt = loadPrompt('testing_prompts/20-withdrawal-subset-farmer.md');

/** The farm office with the Animals desk open on the first herd's page. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

/** Open the herd's Sell tab and start the livestock sale; return its dialog. */
async function openHerdSale(page: Page): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: 'Sell' }).click();
  await office.getByRole('button', { name: /Sell livestock/i }).first().click();
  return page.getByRole('dialog').last();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The gate uses the longest outstanding course for the matching species.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    // The health tab names the longest clock first, with its unit.
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(office.getByText(/day\(s\) left|days? left/i).first()).toBeVisible();
  });

  test('A subset of `animalIds` does not narrow the gate.', async ({ page }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    // The sale form has a head count but no animal subset list.
    await expect(sale.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium-high) - saleGateForHerd skips animal-scoped records and individuals outside the listed animalIds while the milk draw stays herd-wide, and there is no subset UI: animalIds hides in "More arguments" with no per-animal badges or select-all',
    );
    await expect(sale.getByRole('checkbox', { name: /select all/i })).toBeVisible();
    await expect(sale.getByText(/the gate ignores this selection/i)).toBeVisible();
  });

  test('Changing buyer or channel does not reset the withdrawal or residue obligation.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await expect(sale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the sale form has no buyer picker at all, and the buyer card never says the obligation follows the animals rather than the buyer',
    );
    await expect(sale.getByLabel(/buyer/i)).toBeVisible();
    await expect(sale.getByText(/no change/i).first()).toBeVisible();
  });

  test('A reportable standstill holds for its full window despite an `unreported` certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The sale gate lists the standstill row first, in engine order.
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(office.getByText(/Standstill|Quarantine/i).first()).toBeVisible();
    await expect(office.getByText(/day\(s\) left/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Low) - an `unreported` HPAI-standstill move is allowed, marked as evasion and fined only at a later sale; the movement certificate card with its type picker does not exist in Guided Farm',
    );
    await expect(office.getByText(/unreported/i).first()).toBeVisible();
    await expect(office.getByText(/standstill until/i).first()).toBeVisible();
  });

  test('Caller clear flags are ignored and echoed in the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await expect(
      sale.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the ignored clear flags are echoed only in the after-the-fact receipt (outcome-banner.tsx:384-397); the form never shows quarantineCleared as a caller field with its fate before the call',
    );
    await expect(sale.getByText(/ignored/i).first()).toBeVisible();
  });

  test('The sale wizard and movement card show no raw tool name, JSON or `animalIds` key; animals are named and the species is written out.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    // The herd target is currently an engine id.
    await expect(sale.getByText(/H-001/).first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the herd is identified by its engine id and there are no animal rows at all, so animals cannot be named; per-animal ids are published by the engine (observe.ts:1560-1575) and discarded',
    );
    await expect(sale.getByText(/H-001/)).toHaveCount(0);
  });

  test('The countdown shows days with a unit and the treatment name, and a missing health record reads "unavailable", never clear.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a herd whose observation publishes no withdrawal is rendered as a green "Treatment withdrawal: Clear" (herd-plan.ts:879-890), the missing-value-read-as-zero failure; the treatment history has no course end dates',
    );
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The gate preview states the species, the longest course and the standstill before confirm, and the subset is visibly not a factor.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await expect(sale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the preview names no species, longest course or standstill, and there is no subset control for it to declare irrelevant',
    );
    await expect(sale.getByText(/species/i).first()).toBeVisible();
    await expect(sale.getByText(/longest course/i).first()).toBeVisible();
  });

  test('Every attempt ends in an in-dialog receipt that echoes the ignored caller flags and the state value that decided the gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await expect(sale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the receipt shows the verdict and the sale-gate rows, not the ignored caller flags with the state value that decided the gate',
    );
    await expect(sale.getByText(/ignored/i).first()).toBeVisible();
    await expect(sale.getByText(/decided by|state value/i).first()).toBeVisible();
  });

  test('At 360 px the subset list has no horizontal overflow, and axe reports no serious or critical violations with the wizard open.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await noOverflow360(page, { dialog: true });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: there is no subset list, and the sale wizard is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      sale.getByRole('list', { name: /animals/i }),
    ).toBeVisible();
  });
});
