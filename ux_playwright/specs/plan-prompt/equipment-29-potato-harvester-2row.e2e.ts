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
import { noEngineIds } from '../../support/probes.ts';

/**
 * Potato harvester (2-row trailed) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a shop card with the 2-row trailed badge,
 * width, ac/h, potato-only scope, hp, three prices and a 35-day delivery pill;
 * a pre-lift dialog; a pass card; a cure/grade panel; a storage handoff; a
 * journal entry.
 *
 * Analysis (Partially supported): the harvester, root-storage tools, clamp
 * handling and lot passports exist, but there is no pre-lift dialog, no
 * root-storage capacity preflight, no grade/cure panel and no bruise or damage
 * feedback, so storage stays an invisible bottleneck rather than the drama the
 * prompt wants.
 *
 * Results (prompt_results/entity-readiness/crops/potato): partially functional;
 * the crop-scoped harvester is enforced at harvest, root storage and cellar
 * decay are source-live, economics are not established; findings 1 high
 * (POT-01 a zoned lift mints a bu lot root storage refuses), 5 medium
 * (POT-02..POT-06) and 4 low (POT-07..POT-10).
 */
const prompt = loadPrompt('plan-prompt/equipment-29-potato-harvester-2row.md');

/** The dealer list with the harvester selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .locator('ul button', { hasText: 'Potato harvester (2-row trailed)' })
    .first()
    .click();
  return shop;
}

/** The Equipment desk. The harvester is not in the opening fleet. */
async function desk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare owning versus hiring before buying.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    const table = shop.locator('table').first();
    // The owning options compare on one sheet.
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    test.fail(
      true,
      'gap: hiring lives in the separate contractor desk and is not linked from the machine card - the sheet compares only new, used and lease',
    );
    await expect(
      shop.getByRole('button', { name: /Compare with hiring/ }),
    ).toBeVisible();
  });

  test('The 35-day lead and the price/residual/lease figures are clearly distinct.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('35 day lead')).toBeVisible();
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    // Engine authority (stage 1): the harvester is T2 and an unqualified
    // operator is refused with the training path, no cash moved.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'potato_harvester_2row' } },
      ]);
      expect(result.ok, 'an unqualified operator cannot buy T2 kit').toBe(
        false,
      );
      expect(result.code).toBe('TIER_NOT_QUALIFIED');
      expect(JSON.stringify(result)).toMatch(/equipment_training/);
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
          0,
        'a refused T2 purchase posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no residual value figure is shown anywhere on the card or compare sheet',
    );
    await expect(shop.getByText(/residual/i)).toBeVisible();
  });

  test('Potato-only scope, 150 hp requirement and 2 ac/h pace are shown before the pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The scope is printed as a raw id.
    await expect(shop.getByText('Crops: potato')).toBeVisible();
    test.fail(
      true,
      'gap: the dealer row prints no hp (powerHp is null, so the 150 hp requirement is never shown) and no 2 ac/h even though acresPerHour is projected',
    );
    await expect(shop.getByText(/2 ac\/h/)).toBeVisible();
    await expect(shop.getByText(/150 hp/)).toBeVisible();
  });

  test('Storage capacity is checked before lifting, and a full store blocks with a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The storage desk does show free space per structure.
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: root lots get no capacity preflight - the structure picker is a bare id label with no free capacity, and a full cellar surfaces late or not at all; POT-01 (High) makes the zoned path worse: a zoned potato lift mints a bu-unit lot that store_root_crop refuses with INVALID_ROOT_UNIT',
    );
    await expect(
      office.getByText(/Sell, move or expand storage/),
    ).toBeVisible();
  });

  test('Stone, frost, mud and bruise risk are visible before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Moisture and trafficability are real on the field environment board.
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lift dialog exists, and no bruise-risk estimate is projected anywhere - stones and frost live on other boards',
    );
    await expect(
      office.getByRole('region', { name: 'Lift risk chips' }),
    ).toBeVisible();
  });

  test('The cure and grade outcome, including damage reasons, is visible afterwards in the journal and on the lot.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: cure is a sentence of guidance and grade a passport string - no cure stage, temperature band, damage reasons or projected value is kept',
    );
    await expect(
      page.getByRole('region', { name: 'Cure and grade panel' }),
    ).toBeVisible();
  });

  test('A bad lift is visibly worth less at sale, not just flagged.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: grade and damage reasons are engine-only, so a bad lift is never priced into a sale estimate the player can see; POT-05 also refuses cwt potato lots at the co-op with a generic VALIDATION_ERROR instead of ROOT_LOT_USE_SELL_DIRECT',
    );
    await expect(
      page.getByRole('region', { name: 'Sale estimate by grade' }),
    ).toBeVisible();
  });

  test('Service, repair, lay-up and resale are reachable and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('Potato harvester (2-row trailed)').first()).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    await desk(page);
    test.fail(
      true,
      'gap: the harvester is not owned, so no machine detail with service, repair, lay-up or resale can be reached',
    );
    await expect(page.getByRole('region', { name: 'Service history' })).toBeVisible();
  });

  test('Refused actions leave cash, crop and storage unchanged.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no lift refusal receipt shows cash, crop and storage unchanged - the generic outcome only prints a code sentence',
    );
    await expect(
      page.getByRole('region', { name: 'Refusal receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can show the same lift decision and its outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the AI cockpit only shows a generic decision trace with tool rounds, no lift plan, refusals or grade outcome',
    );
    await expect(page.getByRole('region', { name: 'AI run trace' })).toBeVisible();
  });

  test('No raw store, machine or worker id appears in the lift dialog; storage, harvester, tractor and operator are pickers with human labels and current state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: the storage desk prints raw structure ids and machine ids in mono, and there is no lift dialog with capacity-bearing pickers',
    );
    await noEngineIds(page);
  });

  test('The pre-lift deal shows cost, destination free capacity and a labelled grade-risk estimate before Lift enables.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no pre-lift deal exists - the harvest dialog exposes machine and operator only, with risk overrides buried under More arguments',
    );
    await expect(page.getByRole('region', { name: 'Lift plan' })).toBeVisible();
  });

  test('Lot weight is bounded by free capacity and shown in cwt with t / short-ton equivalents.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Inspect structure/ }).first().click();
    // The structure detail really does publish capacity and free space.
    await expect(office.getByText('Capacity', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('Free', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no root lot weight is bounded by free capacity, and no cwt reading shows its t / short-ton equivalent',
    );
    await expect(office.getByText(/cwt/).first()).toBeVisible();
  });

  test('The lift ends in an in-dialog receipt with grade chips and damage reasons, and a next step to lift another field or sell.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: the receipt is generic - no grade chips, no damage reasons, no lift-another or sell next step',
    );
    await expect(
      page.getByRole('button', { name: /Lift another field|Sell at grade/ }),
    ).toBeVisible();
  });

  test('A test asserts a full cellar blocks lifting and leaves potatoes and cash unchanged.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: there is no full-cellar block and no unchanged-state receipt to assert',
    );
    await expect(
      page.getByText(/Sell, move or expand storage first/),
    ).toBeVisible();
  });
});
