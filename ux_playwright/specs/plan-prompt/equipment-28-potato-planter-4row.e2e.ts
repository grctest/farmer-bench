import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Potato planter (4-row) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a shop card with the crop chip, width, hp,
 * ac/h and a 28-day delivery pill; a delivery tracker against the potato
 * window; a machine detail panel; a planting dialog with seed, nitrogen,
 * population and cost; a live pass card; a journal entry.
 *
 * Analysis (Partially supported): the planter is a real catalog machine with a
 * 28-day lead, three price figures, a power check, a calibration board and a
 * planting form, but nothing stages "order before the window", previews potato
 * seed/population/nitrogen from acres, or explains a short stand afterwards.
 *
 * Results (prompt_results/entity-readiness/crops/potato): partially functional;
 * identity, contract gate, blight pressure, cure grade, root-storage decay and
 * the crop-scoped harvester are source-live, economics are not established;
 * findings 1 high (POT-01 a zoned lift mints a bu lot root storage refuses),
 * 5 medium (POT-02 static cure, POT-03 advisory outlet matrix, POT-04 a generic
 * planter is accepted for potato, POT-05 co-op refuses root lots, POT-06
 * PVY/blackleg advisory only) and 4 low (POT-07..POT-10).
 */
const prompt = loadPrompt('plan-prompt/equipment-28-potato-planter-4row.md');

/** The dealer list with the potato planter selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .locator('ul button', { hasText: 'Potato planter (4-row)' })
    .first()
    .click();
  return shop;
}

/** The Equipment desk. The potato planter is not in the opening fleet. */
async function desk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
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
  test('A student can order, receive, attach, calibrate and plant a potato field without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('Potato planter (4-row)').first()).toBeVisible();
    await plainLanguage(page);
    await shop.getByRole('button', { name: 'Close' }).click();
    // Engine authority (stage 1): the planter is T2, 150 hp, potato-scoped and
    // an unqualified operator is refused with the training path, no cash moved.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'potato_planter_4row' } },
      ]);
      expect(result.ok, 'an unqualified operator cannot buy T2 kit').toBe(
        false,
      );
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
    const office = await desk(page);
    test.fail(
      true,
      'gap: no potato-aware surface exists - no crop chip, planting window, seed rate or stand language, and no order-to-plant chain or delivery tracker',
    );
    await expect(
      office.getByRole('region', { name: 'Potato plan card' }),
    ).toBeVisible();
  });

  test('The three price figures are labelled distinctly and never appear as interchangeable aliases.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Price' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Delivery' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Cash after' })).toBeVisible();
    // The lease keeps its monthly unit.
    await expect(table.getByText(/\/mo/)).toBeVisible();
  });

  test('The 28-day lead is shown before ordering and the arrival date is visible afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('28 day lead')).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    await desk(page);
    test.fail(
      true,
      'gap: the lead is a dealer line - no tracker compares today + 28 days with the potato window or shows the arrival date after ordering',
    );
    await expect(page.getByRole('region', { name: 'Delivery tracker' })).toBeVisible();
  });

  test('Potato-only scope is enforced and explained; a corn or beet field cannot be planted.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The scope is printed, but as a raw engine id.
    await expect(shop.getByText('Crops: potato')).toBeVisible();
    test.fail(
      true,
      'gap: the scope is a raw id line with no "Potato only" chip and no explanation of what a corn or beet field would see; POT-04 means the scoped-planter check only constrains a planter with a non-empty crop_scope, so the generic 8-row planter is accepted for potato while the potato harvester is enforced',
    );
    await expect(shop.getByText(/Potato only/)).toBeVisible();
  });

  test('Seed at 2,200 lb/ac and the 200 lb/ac N recommendation are shown before planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Plant a crop');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: the planting dialog has no seed-rate line and no nitrogen recommendation - seed rates live only on the crop desk',
    );
    await expect(action.getByText(/2,200 lb\/ac/)).toBeVisible();
    await expect(action.getByText(/200 lb\/ac/)).toBeVisible();
  });

  test('Calibration status and its population-error consequence are visible before and after a pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: the planter is not owned, and the calibration board publishes a due date and a sentence - the 12% population error (UNCALIBRATED_SEED_ERROR_PCT) and 8% draft uplift are never quantified where the player decides, and potato publishes typical_final_stand_fraction null so no stand fudge can hide',
    );
    await expect(page.getByRole('region', { name: 'Calibration' })).toBeVisible();
    await expect(page.getByText(/population error/i)).toBeVisible();
  });

  test('Weather, condition, service hours and fuel each visibly affect the pass and its cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Plant a crop');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the preview is the generic dry run - no weather, condition, service-hour or fuel line is shown beside the pass cost',
    );
    await expect(action.getByRole('region', { name: 'Pass preview' })).toBeVisible();
  });

  test('A failed/refused planting changes nothing and offers a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: a refused planting is only a code-and-sentence outcome - the dialog offers no next action such as buying seed or switching the tractor',
    );
    await expect(page.getByRole('region', { name: 'Refusal next steps' })).toBeVisible();
  });

  test('Service, repair, lay-up, sale and auction are reachable from the machine detail and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: the potato planter is not owned, so its detail page (and the service, repair, lay-up, sale and auction entries) cannot be reached at all',
    );
    await expect(page.getByRole('region', { name: 'Service history' })).toBeVisible();
  });

  test('The journal entry can be inspected and matches the numbers in Holdings and Finance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal itself is real and inspectable.
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    test.fail(
      true,
      'gap: no potato planting pass exists to post a journal entry with numbers that Holdings and Finance could reconcile',
    );
    await expect(page.getByRole('region', { name: 'Journal entry' })).toBeVisible();
  });

  test('The AI cockpit can replay the same sequence and show where the plan succeeded or was refused.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the AI cockpit only shows a generic decision trace with no potato planting steps or economics',
    );
    await expect(page.getByRole('region', { name: 'AI run trace' })).toBeVisible();
  });

  test('No raw planter, tractor, worker or tool id appears in the shop card, planting dialog or journal; machines and people are pickers with human labels.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('Potato planter (4-row)').first()).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    await desk(page);
    test.fail(
      true,
      'gap: the equipment fleet prints raw machine ids in mono, and the tool index prints raw tool names',
    );
    await noEngineIds(page);
  });

  test('Seed and nitrogen are bounded whole-lb fields with units, defaulted from acres, and their price plus cash after are shown before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Plant a crop');
    test.fail(
      true,
      'gap: neither a seed nor a nitrogen field exists on the planting form, so bounds, units, acre defaults and cash after cannot be read',
    );
    await expect(
      action.getByRole('spinbutton', { name: /Seed/ }),
    ).toBeVisible();
  });

  test('An overdue calibration and a post-window arrival each show their cost in stand loss or dollars before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: no calibration-penalty line and no window-arrival warning is attached to the plant dialog',
    );
    await expect(page.getByRole('region', { name: 'Delivery risk' })).toBeVisible();
  });

  test('The pass ends in an in-dialog receipt that repeats field, acres, seed, population and cash, and offers another field.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: the generic receipt carries no seed or population lines and offers no another-field action',
    );
    await expect(
      page.getByRole('button', { name: /Plant another field/ }),
    ).toBeVisible();
  });

  test('At 360 px the planting dialog has no horizontal overflow and axe is clean with it open; a test asserts the stand equals planted population minus real losses.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Plant a crop');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the preview publishes no planted population or stand attribution, so the stand equation cannot be asserted',
    );
    await axeClean(page, { dialog: true });
    await expect(action.getByText(/stand .*population/i)).toBeVisible();
  });
});
