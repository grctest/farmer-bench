import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower seed and plugs - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Flower seed & plugs` card in the Shop; a
 * `Plan flowers` flow; a lot card in inventory; the planting wizard's `Seed
 * lot` step; a delivery notice in the Inbox.
 *
 * Analysis (Partially supported): the Shop seeds shelf, the generic
 * `order_input` form with its price/stock/total summary, seed lots with purity
 * and licence gates on the Seed board, and a planting form that accepts a seed
 * lot already exist; but there is no flower-specific shelf or crop filter, no
 * unit-type labels (plug tray vs seed packet), no comparison table, no per-acre
 * coverage readout, no deposit/lead-time staging, and the lot picker is not
 * filtered or annotated by the crop it plants, so the three sunflower-ish
 * identities stay indistinguishable until the engine refuses.
 *
 * Results (prompt_results/entity-readiness/inputs/flower-seed-and-plugs):
 * partially functional; seed 42, realism_v1, 365 days, runtime not re-probed;
 * findings 1 high, 2 medium, 2 low - plug SKUs are purchasable but unusable
 * (FLW-01), flower population bands never set the persisted stand target
 * (FLW-02), saved-seed/relicensing has no flower guard (FLW-03) and plug ids
 * fall outside the seed identity (FLW-04).
 */
const prompt = loadPrompt('plan-prompt/inputs-09-flower-seed-and-plugs.md');

/** Open the farm shop on its seeds shelf. */
async function seedShelf(page: Page): Promise<Locator> {
  await startFarm(page);
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop.getByRole('heading', { name: 'Farm shop' })).toBeVisible();
  return shop;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell the three sunflower-ish SKUs apart and explain which field each plants.', async ({
    page,
  }) => {
    const shop = await seedShelf(page);
    // The shelf is real: searchable product rows with a price/unit and Order.
    await expect(shop.getByRole('textbox', { name: 'Search products' })).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Order' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the three sunflower identities are a catalog fact with no UI voice - sunflower (oilseed), sunflower_flowers and cut_flowers are separate crop ids (schemas.ts:44-70) but the shelf shows no crop badge and the picker label is the raw productId (lotId) (entity-options.ts:329-337); FLW-01 adds that plug SKUs are purchasable but not recognised by the planting gate',
    );
    await expect(shop.getByText(/Cut flowers/).first()).toBeVisible({
      timeout: 2_000,
    });
    await expect(shop.getByText(/Sunflower flowers/).first()).toBeVisible({
      timeout: 2_000,
    });
    await expect(shop.getByText(/Sunflower - oilseed/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A wrong-crop lot cannot be planted, with a reason shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await openAction(page, 'Plant a crop');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(plant.getByText('How this works')).toBeVisible();
    // Engine authority (stage 5): the crop-scoped seed gate is live for seed
    // SKUs - a mismatched lot is refused with the expected product named.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the planting tool exists').toContain('plant_field');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the lot picker is not crop-aware - every seed lot is offered for every crop, with no disabled rows and no reason text (action-fields.ts:528-547, entity-options.ts:329-337), so a wrong-crop choice is only caught by the engine after submission',
    );
    await expect(plant.getByText(/wrong crop/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The order shows deposit, balance, lead time and acres covered before the player pays.', async ({
    page,
  }) => {
    await startFarm(page);
    const order = await openAction(page, 'Order supplies');
    // The summary does publish unit price, stock and total.
    await expect(order.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(order.getByText(/total/i).first()).toBeVisible();
    // Engine authority (stage 3): the input order tool is live and discloses
    // the deposit as a fraction of the order.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the input order tool exists').toContain('order_input');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no deposit/balance/lead-time staging - the summary shows unit price, on-farm stock, pending and total (action-summary.ts:75-140) and cash leaves in full at order (action-fields.ts:1110-1114), with no acres-covered line',
    );
    await expect(order.getByText(/acres covered/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Delivery creates exactly one lot with a crop identity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery notice exists to mint a lot with a crop identity - scheduled orders are projected in the engine (observe.ts:329) but the inbox has no seed-delivery card and no "identity confirmed" line',
    );
    await expect(office.getByText(/identity confirmed/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The seed expense appears once in the season report.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season report has no seed expense line attributed to the lot it came from, so a single posting cannot be checked',
    );
    await expect(page.getByText(/seed expense/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rejections are specific and non-destructive.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok, 'a batch with one bad call is refused').toBe(false);
      const rejected = result.results.at(-1);
      expect(rejected?.ok).toBe(false);
      expect(rejected?.code, 'the refusal names a specific code').toBeTruthy();
      expect(
        result.results.some((entry) => entry.rolledBack === true),
        'the earlier call is rolled back, not applied',
      ).toBe(true);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused batch moves no cash',
      ).toBe(before.context?.finance?.cashCents ?? 0);
      expect(
        after.context?.session.phase,
        'the phase did not advance on a refused batch',
      ).toBe(before.context?.session.phase);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The order form uses one shell with the planting wizard, and no raw SKU id, tool name or JSON is shown where a crop identity and unit label will do.', async ({
    page,
  }) => {
    await startFarm(page);
    const order = await openAction(page, 'Order supplies');
    await expect(order.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(order.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const plant = await openAction(page, 'Plant a crop');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(plant.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: the product and lot fields are raw ids (entity-options.ts:329-337) and the tool index prints action.toolName on every row (tool-index-dialog.tsx:97-116) - no crop-identity and unit label is offered',
    );
    await expect(order.getByText(/\bseed_[a-z_]+\b/)).toHaveCount(0);
  });

  test("Quantity is a bounded whole number with the SKU's unit named, and the review shows deposit, balance, ETA and acres covered before `Pay deposit`.", async ({
    page,
  }) => {
    await startFarm(page);
    const order = await openAction(page, 'Order supplies');
    await expect(order.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      "gap: quantity is a plain integer named generically and using quick values 1/10/25/50/100 (action-fields.ts:494-502), not the SKU's unit (plug trays, seed packets); the review has no deposit, balance, ETA or acres line and no Pay deposit step, while FLW-02 shows the flower population band never sets the persisted stand target",
    );
    await expect(
      order.getByRole('button', { name: /Pay deposit/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Ordering, delivery and planting each end in a receipt, and the per-acre figure is labelled `est.` until the lot settles it.', async ({
    page,
  }) => {
    await startFarm(page);
    const order = await openAction(page, 'Order supplies');
    await order.getByRole('button', { name: 'Review' }).click();
    // The review step does answer with a receipt or a refusal in words.
    await expect(
      order.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt does not summarize an order, delivery and planting, and no per-acre figure is labelled est.',
    );
    await expect(order.getByText(/\best\./).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Disabled lot rows keep their reason in text and in the accessible name; at 360 px the comparison table reflows without overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    const shop = await seedShelf(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no lot picker with disabled rows carrying a reason, and no comparison table to reflow - the shelf is a flat product list (shop-dialog.tsx:531-578)',
    );
    await expect(
      shop.getByRole('listitem', { name: /wrong crop|no quantity/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names "a sunflower-oilseed lot cannot be planted as sunflower flowers".', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'Plant a crop');
    test.fail(
      true,
      'gap: the named scenario has no surface - no sunflower-oilseed lot identity is shown and no mismatch message reads "This lot is sunflower (oilseed), not sunflower flowers"',
    );
    await expect(
      page.getByText(/sunflower \(oilseed\).*not sunflower flowers/i),
    ).toBeVisible({ timeout: 2_000 });
  });
});
