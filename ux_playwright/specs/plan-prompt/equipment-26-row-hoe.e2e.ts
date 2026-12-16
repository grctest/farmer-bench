import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Row hoe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Inter-row window" card with spacing and
 * canopy status, a Row Hoe Planner, a crop-injury warning and a canopy-closed
 * refusal card.
 *
 * Analysis (Partially supported): the row hoe is a first-class action and the
 * planner row correctly disables it for broadcast crops while warning about
 * injury from stage and spacing, and the operator picker shows skill beside
 * names, but canopy status and days to closure never appear, the injury warning
 * ignores the chosen operator's skill, and booked injury is invisible
 * afterwards.
 *
 * Results (prompt_results/entity-readiness/equipment/row-hoe): partially
 * functional; the inter-row loop is source-verified end to end and economics
 * are not established; findings 3 medium (WEED-01 cultivation does not move
 * herbicide-resistance state, COLD-EXPOSURE-CAP, USED-BASIS) and 3 low
 * (HOE-01-PARTIAL, COLD-WEAR-VALUE, LAYUP-DEAD-BRANCH).
 */
const prompt = loadPrompt('plan-prompt/equipment-26-row-hoe.md');

/** The Crops desk, where the weed planner row lives. */
async function crops(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open a tool from the office's full tool index by its player label. */
async function openTool(page: Page, label: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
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
  test('A student can hoe a row crop and see the weed and injury outcome without reading JSON or a tool name.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Row-hoe pass');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the pass shows no canopy strip and no injury band - the outcome (weeds removed, injury booked) is only a generic order result',
    );
    await expect(
      action.getByRole('region', { name: 'Row Hoe Planner' }),
    ).toBeVisible();
  });

  test('Row spacing, crop stage and canopy status are visible before confirming.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Row-hoe pass');
    // The description already names spacing and canopy as the gates.
    await expect(
      action.getByText(/spacing and canopy allow/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: canopy status and days to closure are never projected - "late canopy" is inferred from the crop stage engine-side, and row spacing only renders when a zone carries it',
    );
    await expect(action.getByText(/days to closure/)).toBeVisible();
  });

  test('A closed canopy or non-row crop is refused with a reason and next step.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: the engine refuses at activation with CANOPY_CLOSED, HOE_NON_ROW_CROP and ROW_SPACING_MISMATCH (row spacing below 0.3 m), but the desk never shows canopy status, days to closure or the refusal next step; HOE-01-PARTIAL means the row-spacing test is a generic floor, not the hoe\'s own row match',
    );
    await expect(office.getByText(/canopy is closed/i)).toBeVisible();
  });

  test('Operator skill affects the injury warning before the pass.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Row-hoe pass');
    await expect(action.getByLabel('Operator')).toBeVisible();
    test.fail(
      true,
      'gap: the injury warning ignores the chosen operator - hoeInjuryRisk uses stage and spacing only, while weedPassTimingOutcome applies late canopy 0.75 (0.6 with low skill), low skill 0.85, and books injury up to 0.15 as sprayDamage',
    );
    await expect(action.getByText(/Operator skill is low/)).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once.', async ({
    page,
  }) => {
    await crops(page);
    // Engine authority (stage 2): the hoe is 400,000 c with a zero-day lead,
    // and a second purchase is refused without a cash move.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const first = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'row_hoe' } },
      ]);
      expect(first.ok, `the row hoe should be orderable: ${first.code}`).toBe(
        true,
      );
      expect(first.results[0]?.details?.['purchasePriceCents']).toBe(400_000);
      expect(first.results[0]?.details?.['delivered']).toBe(true);
      const afterFirst = await sessionDetail(request, sessionId);
      const cashAfterFirst = afterFirst.context?.finance?.cashCents ?? 0;
      expect(cashBefore - cashAfterFirst).toBe(400_000);
      const second = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'row_hoe' } },
      ]);
      expect(second.ok, 'a second hoe is refused').toBe(false);
      expect(second.code).toBe('DUPLICATE_EQUIPMENT');
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
          0,
        'the refused retry posts no cash',
      ).toBe(cashAfterFirst);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no hoe receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled hoe receipt' }),
    ).toBeVisible();
  });

  test('The hoeing log persists and records injury.', async ({ page }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: no hoeing log exists - work orders are grouped by status, and booked injury (sprayDamage) is never projected',
    );
    await expect(office.getByRole('region', { name: 'Hoeing log' })).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-hoe.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the hoeing surface; the operator picker shows skills as words beside names.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: the planner prints the field as a raw mono id, and no operator picker with skill words is drawn without an open action form',
    );
    await noEngineIds(page);
  });

  test('Operator skill and injury risk are visible in the preview before Hoe, and a closed canopy is refused with days-to-closure and a next step.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: the preview is the generic dry run - no operator skill, injury band or canopy countdown is rendered',
    );
    await expect(page.getByRole('region', { name: 'Hoe preview' })).toBeVisible();
  });

  test('A forced low-skill pass books the injury on the receipt and the crop card with its reason.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: sprayDamage is stored at settlement but never projected - the stand card has no damage row, so the injury cannot be booked or explained',
    );
    await expect(page.getByText(/injury booked/)).toBeVisible();
  });

  test('The deal (acres, hours, litres, dollars, weeds removed, injury risk) is visible before Hoe, and the receipt keeps the settled outcome.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: no hoe deal is previewed and no receipt keeps a settled outcome',
    );
    await expect(page.getByRole('region', { name: 'Hoe deal' })).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the injury booking.', async ({
    page,
  }) => {
    await crops(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Row Hoe Planner does not exist; only the Crops desk can be measured at 360 px, and no injury is ever booked to a receipt',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('region', { name: 'Hoe receipt' })).toBeVisible();
  });
});
