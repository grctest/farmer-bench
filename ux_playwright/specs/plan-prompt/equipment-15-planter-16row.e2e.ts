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
  plainLanguage,
} from '../../support/probes.ts';

/**
 * 16-row planter - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Big window" card when more acres are ready
 * than the window can comfortably cover; a Planting Wizard scaled for
 * multi-field runs; a "Breakdown exposure" warning when the planter is near
 * service or low condition; a stand-check card.
 *
 * Analysis (Partially supported): the 16-row plants through the same Guided
 * Plant chore and shares the full machine dossier with the 8-row, but nothing
 * in the UI expresses scale: there is no coverage forecast, block board, T2
 * explanation at the shop, or breakdown-exposure estimate, and the 21-day lead
 * is a catalog number the player meets only after ordering.
 *
 * Results (prompt_results/entity-readiness/equipment/planter-16row): partially
 * functional; technical support is source-verified end to end with drift in
 * stages 4, 5, 6, 8, 9 and 10, and economics are not established; findings 4
 * medium (NEW-CAL-DEBT, COLD-EXPOSURE-CAP, NO-TILL-COULTER-DEAD, USED-BASIS)
 * and 3 low (COLD-WEAR-VALUE, SEED-BUFFER-CLAIM, GROUNDED-CONFLATION).
 */
const prompt = loadPrompt('plan-prompt/equipment-15-planter-16row.md');

/** The Equipment desk. The 16-row planter is not in the opening fleet. */
async function desk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The dealer list with the 16-row planter selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: 'Planter (16-row)' }).first().click();
  return shop;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can plan and run a multi-field block without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('Planter (16-row)').first()).toBeVisible();
    await plainLanguage(page);
    await shop.getByRole('button', { name: 'Close' }).click();
    const office = await desk(page);
    await expect(
      office.getByRole('button', { name: 'Select machine Planter (16-row)' }),
      'the opening fleet does not include a 16-row planter',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: plant_field is one field per call and the plan tray batches chores, not fields - there is no block board with acres, window days and an order',
    );
    await expect(
      office.getByRole('region', { name: 'Multi-field planting board' }),
    ).toBeVisible();
  });

  test('The 21-day lead is visible before purchase and tracked after.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The dealer row carries the lead before purchase.
    await expect(shop.getByText('21 day lead')).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    const office = await desk(page);
    test.fail(
      true,
      'gap: the lead is a shop fact - no delivery tracker compares the 21 days with the planting window or warns that the planter lands after it',
    );
    await expect(
      office.getByRole('region', { name: 'Delivery tracker' }),
    ).toBeVisible();
  });

  test('The coverage forecast shows whether the player is on pace for the window.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: no view multiplies the catalog 9 ac/h by working hours and compares it with ready acres and window days - acres_per_hour is published but no frontend code reads it',
    );
    await expect(
      office.getByRole('region', { name: 'Coverage forecast' }),
    ).toBeVisible();
    await expect(office.getByText(/on pace|behind|ahead/i)).toBeVisible();
  });

  test('A mid-window breakdown shows stranded acres and at least one recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: the dossier shows condition, service and repair days but nothing converts a repair into stranded acres or offers a contractor-cover choice',
    );
    await expect(
      office.getByRole('region', { name: 'Breakdown exposure' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Service now|contractor/ }),
    ).toBeVisible();
  });

  test('T2 gating is explained in plain language.', async ({ page }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The tier badge is real, but it only names the tier.
    await expect(shop.getByText('T2', { exact: true })).toBeVisible();
    // Engine authority (stage 1): T2 admission is gated on qualification, the
    // refusal names equipment_training and manage_workforce, and it posts no cash.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'planter_16row' } },
      ]);
      expect(
        result.ok,
        'an unqualified operator cannot buy T2 kit',
      ).toBe(false);
      expect(result.code).toBe('TIER_NOT_QUALIFIED');
      expect(
        JSON.stringify(result),
        'the refusal names the qualification path',
      ).toMatch(/equipment_training/);
      expect(
        JSON.stringify(result),
        'the refusal names the enabling tool',
      ).toMatch(/manage_workforce/);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused T2 purchase posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the shop shows the T2 badge but not the requirement or the path - no "Needs T2: equipment training" line, and the engine refusal is a bare code',
    );
    await expect(shop.getByText(/Needs T2/)).toBeVisible();
  });

  test('Stands are inspectable per field and per zone after planting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: the stand check is field-level - the zone board has strip rows but no emerged population per swath zone, so headland versus middle cannot be compared',
    );
    await expect(
      office.getByRole('region', { name: 'Stand check per zone' }),
    ).toBeVisible();
  });

  test('The preview always shows seed, hours, diesel, cost and expected stand.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: the generic action dialog aggregates nothing - no block preview shows seed, hours, diesel, cost or expected stand',
    );
    await expect(
      office.getByRole('region', { name: 'Block preview' }),
    ).toBeVisible();
  });

  test('Retrying a rejected pass does not double-plant or double-charge.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or field id appears on the board or in the wizard; fields, tractor and seed are named pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as planter_8row, and no block board or wizard with named field, tractor and seed pickers exists',
    );
    await noEngineIds(page);
  });

  test('Population and depth are bounded, unit-labelled and defaulted, with the per-field split shown before Plant.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: no block wizard renders a population (seeds/ac) or depth (in) stepper, a crop-recommendation default or a per-field split',
    );
    await expect(
      office.getByRole('spinbutton', { name: /Population/ }),
    ).toBeVisible();
  });

  test('The coverage verdict is labelled with its assumptions, and the block preview shows acres, seed, hours, diesel, cost, stand and window days consumed before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: there is no coverage verdict and no block preview - assumptions (condition, weather, hours) are stated nowhere',
    );
    await expect(
      office.getByRole('region', { name: 'Coverage forecast' }),
    ).toBeVisible();
    await expect(office.getByText(/±/)).toBeVisible();
  });

  test('A skipped field stays visible with its reason, and the block ends in a per-field receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    test.fail(
      true,
      'gap: no block exists to keep a skipped field in, and there is no per-field block receipt',
    );
    await expect(
      office.getByRole('region', { name: 'Block receipt' }),
    ).toBeVisible();
  });

  test('At 360 px the block board has no horizontal overflow and axe is clean with the wizard open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the multi-field block board and wizard do not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Multi-field planting board' }),
    ).toBeVisible();
  });
});
