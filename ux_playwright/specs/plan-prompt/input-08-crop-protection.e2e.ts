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
 * Crop protection - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a pest alert on the crop card (`Aphids above
 * threshold - Field 2`); a `Spray planner` in the field drawer; a `Wind window`
 * chip; a buffer ring on the farm map; a residue badge on the harvest lot; a
 * certification checklist.
 *
 * Analysis (Partially supported): the engine enforces labels as hard gates and
 * the pest desk already publishes a real label table, a three-way protection
 * comparison, a resistance review and a plant-back line, but the spray form
 * itself shows no pass/caution/fail checklist, no buffer map, no pollinator or
 * PHI countdown on the field, and no inspection log, so the professional
 * decision is only visible after the fact.
 *
 * Results (prompt_results/entity-readiness/inputs/crop-protection): partially
 * ready; overall Partially functional, economics not evidenced; findings
 * 0 critical, 1 high (PRO-1), 3 medium (PRO-2, PRO-3, PRO-5), 3 low
 * (PRO-4, PRO-6, PRO-7).
 */
const prompt = loadPrompt('plan-prompt/input-08-crop-protection.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can read a product label and explain rate, PHI, REI and buffer in their own words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop protection labels')).toBeVisible();
    // The exact label numbers are published...
    await expect(office.getByText('PHI', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('REI', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('Buffer', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: PRO-4 - labels are numeric rows only - no plain-language summary explains PHI, REI or the buffer in words the player can repeat; the label-by-crop index is permanently empty because no label row defines crops',
    );
    await expect(office.getByText(/Do not spray within/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A spray with any failed condition is blocked or clearly priced, with the next valid action shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: PRO-2 - the engine evaluates wind, buffer, PHI, REI and stage inside spray_field and returns codes afterwards - no pre-spray checklist renders pass/caution/fail rows with a next valid action; an incomplete strict ticket returns the unregistered INCOMPLETE_TICKET, which becomes a HARNESS_ERROR',
    );
    await expect(office.getByText(/next valid action/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The rate can never exceed the label maximum through the UI.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The label maximum exists as a published number...
    await expect(office.getByText('Max rate', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: PRO-1 - the spray rate field is min 0 with no schema cap - the engine refuses above the label maximum only after submit, so the UI can exceed it; the documented rate_l_ac alias skips the booking pre-check entirely, and LABEL_RATE_EXCEEDED is an unregistered code that becomes a HARNESS_ERROR',
    );
    await expect(
      office.getByRole('spinbutton', { name: /rate/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Wind, buffer and pollinator risks are visible before the spray is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Pollinator notices', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: PRO-3 - pollinator notices exist, but no wind figure and no buffer ring or distance list is shown beside them before a spray is committed, and the published annual maximum rate is never enforced across passes',
    );
    await expect(office.getByText(/wind/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Residues and the plant-back date are visible after spraying and at harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The label panel publishes the plant-back window and the review tab has a
    // plant-back sentence.
    await expect(office.getByText('Crop protection labels')).toBeVisible();
    test.fail(
      true,
      'gap: PRO-5 - plant-back is a label row and a review sentence only, and no residue badge reaches the harvest lot - the sale gate says the buyer residue test is not published, and no fixed-seed spray response evidences the economics',
    );
    await expect(office.getByText(/residue/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Inventory and cash move exactly once.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no spray receipt reconciles one inventory move to one cash posting',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('Every spray is recorded with conditions and can be reviewed later.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: PRO-6 - no spray history records the conditions of a pass for later review - spray facts stay in generic records and the Journal; expiry is a lot-id marker with a caller override',
    );
    await expect(office.getByText(/spray history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, JSON or product id appears on the spray surface; products are chosen by name and resistance groups read `Group 4A` with a plain-word gloss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop protection labels')).toBeVisible();
    test.fail(
      true,
      'gap: PRO-7 - the selected product id prints in monospace and no resistance group reads as a labelled Group with a gloss - the mode history is a record-based proxy, and the fallback schema advertises keys the handler never reads',
    );
    await expect(office.getByText(/Group \d+[A-Z]?/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rate, wind, temperature, buffer and PHI are bounded, unit-labelled and defaulted, and the rate hard-caps at the label maximum.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Units are published on every label row...
    await expect(office.getByText(/mph/).first()).toBeVisible();
    await expect(office.getByText(/L\/ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: PRO-1 - no spray form exists with bounded, unit-labelled, defaulted rate, wind, temperature, buffer and PHI inputs - the label is a read-only table, and the rate can bypass the label maximum through the rate_l_ac alias',
    );
    await expect(
      office.getByRole('spinbutton', { name: /wind/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The review shows rate, total product, cost, wind, buffer, PHI date, pollinator warning and resistance status together, and the spray ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no spray review exists, so rate, total product, cost, wind, buffer, PHI date, pollinator warning and resistance status are never shown together with a receipt',
    );
    await expect(office.getByText(/resistance status/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A residue figure is labelled a projection until the lab settles it; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no residue figure is shown at all (the buyer test is not published), so it cannot be labelled a projection until a lab settles it',
    );
    await expect(office.getByText(/projection/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the wizard has no horizontal overflow, targets are 44 px, and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    test.fail(
      true,
      'gap: no spray wizard exists to measure for overflow or 44 px targets; only the Pest desk shell is checked',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Spray planner' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
