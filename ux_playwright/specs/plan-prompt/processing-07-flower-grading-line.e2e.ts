import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Flower grading line - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Processing -> Flower grading line;
 * Harvest -> "Send flowers to grading"; Holdings -> Flower line card; Inbox
 * "Bunches are wilting" / "Bouquet order ready"; Plan-queue "Grade flower
 * bunches" / "Pack and cool"; suggestion "Florist A bunch - sell premium";
 * journal.
 *
 * Analysis (Partially supported): the Florist bench already shows the flower
 * grade mix, per-lot vase life and cooler readings, a cull tray, the buyer's
 * cull rule and an enterprise budget, and a flower_grading postharvest line
 * plus bouquet, wreath and dried-flower processing lines exist, but there is no
 * grading table with per-bunch grade reasons, no packing or bouquet recipe
 * flow, no per-grade price board, and no per-batch labour, energy or packaging
 * cost.
 */
const prompt = loadPrompt('plan-prompt/processing-07-flower-grading-line.md');

/** Open the Processing desk, where the florist bench lives. */
async function processing(page: Page) {
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Processing lines', { exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can take fresh bunches through grading, cooling, packing and sale without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    // The packhouse card is the flower chain's shell, and it is honest about being empty.
    await expect(office.getByText(/No packhouse lines are installed/)).toBeVisible();
    test.fail(
      true,
      'gap: the Florist bench is not even rendered without flower lots or crop rows (florist-bench.tsx:70-72), and no fresh bunch can be graded, cooled, packed or sold - there is no intake and no grading table',
    );
    await expect(office.getByText(/No fresh flower bunches/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('Grades A/B/C/cull come from stem quality and are explained, never typed in.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: there is no grading table - lots are a flat list with a grade badge and an attribute sentence, so a bunch never shows why it is A rather than B, and no stamp action exists',
    );
    await expect(office.getByRole('textbox', { name: /grade/i })).toHaveCount(0);
    await expect(office.getByText(/grade reason/i).first()).toBeVisible();
  });

  test('No screen offers a price input; every price is read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no price board is shown for flowers - the bench publishes one market price per product and marks the A/B/C ladder "not published", so there is no per-grade read-only price',
    );
    await expect(office.getByRole('textbox', { name: /price/i })).toHaveCount(0);
    await expect(office.getByText(/price board/i)).toBeVisible();
  });

  test('Cooling slows decay; packing preserves grade.', async ({ page }) => {
    await startFarm(page);
    const office = await processing(page);
    await expect(office.getByText(/Cooling preserves grade/)).toBeVisible();
    test.fail(
      true,
      'gap: no cooler panel exists for flowers (the bench is not rendered), the cooler decay rate is not projected, and packing is not implemented for flowers',
    );
    await expect(office.getByText(/packing preserves grade/i)).toBeVisible();
  });

  test('Bouquet economics show inputs, costs and output value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: recipe economics are not projected - the compare strip shows gross only and the margin block is marked not published, so no bouquet input, cost and output value is shown',
    );
    await expect(office.getByText(/bouquet margin/i)).toBeVisible();
  });

  test('Labour, energy and packaging costs are itemized.', async ({ page }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: the enterprise budget aggregates labour, cooler, packing and cull loss, but no per-batch cost line exists, so a single bouquet\'s margin cannot be checked',
    );
    await expect(office.getByText(/labour .*packing/i)).toBeVisible();
  });

  test('The line has resale/NAV value shown once.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no flower line or cooler NAV line exists anywhere, let alone once',
    );
    await expect(page.getByText(/NAV/).first()).toBeVisible();
  });

  test('Unimplemented steps are honestly disabled, not faked.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: unbuilt pieces are only a reason sentence in the bench - no step is kept visible and disabled with its place, and the bench itself is not even rendered on the opening farm',
    );
    await expect(
      page.getByRole('button', { name: /pack|grade|intake/i }).first(),
    ).toBeDisabled();
  });

  test('Cull cannot reach the premium florist outlet.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no flower lot exists, so the cull tray and its premium-outlet rule are not rendered and the rejection cannot be exercised',
    );
    await expect(
      page.getByText(/cannot be sold as florist A/i),
    ).toBeVisible();
  });

  test('No form offers a grade or price input; the reasons for each grade are shown as text beside the stamp.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no grading form exists, so no stamp with a reason line is shown',
    );
    await expect(office.getByText(/grade stamp/i).first()).toBeVisible();
  });

  test('Packing and bouquet dialogs preview the grade mix, costs and estimated margin before confirm, labelled "estimate".', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no packing or bouquet dialog exists, so no grade-mix, cost or margin preview is shown before confirm',
    );
    await expect(
      page.getByText(/estimated margin|margin \(estimate\)/i),
    ).toBeVisible();
  });

  test('Each step ends in an in-dialog receipt with itemized costs and the updated grade mix, in one shell across intake, grading, cooler and sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no step can be run, so no in-dialog receipt with itemized costs and the updated grade mix exists',
    );
    await expect(office.getByRole('button', { name: 'Next step' })).toBeVisible();
  });

  test('At 360px the list view has no horizontal overflow, targets are 44 px, axe is clean, and a test names the cull-to-premium rejection.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no list view is rendered as a keyboard list, and the cull-to-premium rejection message does not exist',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByText(/cannot be sold as florist A/i),
    ).toBeVisible();
  });

  test('An unimplemented step stays visible, disabled with "Coming soon - research in progress", and a wilting bunch shows its days and warm-days reason as text.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: unimplemented steps are a not-published sentence, not a disabled control that keeps its place, and no wilting bunch readout exists',
    );
    await expect(
      page.getByText(/Coming soon - research in progress/i).first(),
    ).toBeVisible();
    await expect(page.getByText(/sat warm \d+ days/i)).toBeVisible();
  });
});
