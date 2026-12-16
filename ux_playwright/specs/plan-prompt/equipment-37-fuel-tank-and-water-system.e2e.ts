import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Fuel tank and water system - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Utilities cards "Diesel tank" and "Water
 * system"; Plan-queue "Order diesel"; Inbox price and freeze alerts; journal;
 * Holdings; suggestion "Buy 1,000 L to hit the 5% tier".
 *
 * Analysis (Partially supported): the Equipment desk has a strong yard-diesel
 * card (level, quote, tier ladder, delivery fee, elevator premium, machine
 * reserves) and the Water desk covers rights, winterisation and service, but
 * there is no guided diesel order with a live quote, no pending-delivery state
 * on the card, no receipt, and the water system's freeze/failure status is
 * split between the herd row, the animals desk and the water desk rather than
 * shown as one utility.
 *
 * Results (prompt_results/entity-readiness/equipment/fuel-tank-and-water-system):
 * partially functional - 1 high (FS-01), 3 medium (FS-02, FS-03, FS-04), 1 low
 * (FS-05); pricing, tiers, the elevator premium, next-morning delivery, the
 * 5 L reserve, freeze fraction, trough heat, storm/flood, repair and sale are
 * live, but yard capacity and tank condition come from constants rather than
 * the persisted fuel_tank structure (FS-01).
 */
const prompt = loadPrompt('plan-prompt/equipment-37-fuel-tank-and-water-system.md');

/** Open the Equipment desk, where the diesel card lives. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** Open the Water & Energy desk, where the water system lives. */
async function water(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Water service')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can order diesel, refuel and protect water without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    test.fail(
      true,
      'gap: no guided diesel order, machine refuel or water-protection sequence exists - the guided refuel action requires a machine target, so the yard restock has no verb',
    );
    await expect(
      office.getByRole('region', { name: 'Diesel order' }),
    ).toBeVisible();
  });

  test('The quote breaks out base price, delivery and tier discount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Delivery review')).toBeVisible();
    test.fail(
      true,
      'gap: no diesel order quote exists, so base price, delivery fee and tier discount are never itemised as separate lines (results: FS-05 Low - the published quote omits the 15c/L fee and the 2%/5% tiers)',
    );
    await expect(office.getByText(/base price/i)).toBeVisible();
    await expect(office.getByText(/delivery fee/i).first()).toBeVisible();
  });

  test('The 2% / 5% tiers and the elevator premium are visible and applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    await expect(office.getByText(/elevator pump costs/i)).toBeVisible();
    test.fail(
      true,
      'gap: the ladder and premium are named as sentences, but no fill-to-tier suggestion or side-by-side elevator comparison is rendered (results stage 4: 500 L earns 2%, 1,000 L earns 5%, and the pump charges +20c/L)',
    );
    await expect(office.getByText(/fill to 1,000 L for 5%/i)).toBeVisible();
  });

  test('Next-morning delivery is scheduled and cannot be double-claimed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Delivery review')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery can be ordered, so neither the next-morning arrival nor the double-claim guard is shown - FuelDeskView has no delivery field (results: FS-01 High - after the tank is sold a delivery can still mint a diesel lot referencing the missing structure)',
    );
    await expect(office.getByText(/arrives tomorrow morning/i)).toBeVisible();
  });

  test('The 5 L reserve is enforced and explained.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The card already explains the reserve as an unreachable floor.
    await expect(
      office.getByText(/reserve as an unreachable floor/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the yard gauge has no reserve band and no "work stops" explanation; the 5 L floor appears only on machine rows and a footnote (results stage 3: fuelBurnAgainstReserve never burns below 5 L)',
    );
    await expect(office.getByText(/5 L reserve/i)).toBeVisible();
  });

  test('Freeze fraction and animal refusal are visible and fixable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: frost risk is a badge at most; there is no freeze fraction, no refusal report and no fix action on the water desk (results: FS-02 Medium - a water system at condition 1-20 still supplies stock water despite the shared failure threshold of 20)',
    );
    await expect(office.getByText(/freeze fraction/i)).toBeVisible();
  });

  test('Repair/protection/disposal are reachable and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Infrastructure watch')).toBeVisible();
    test.fail(
      true,
      'gap: no repair, protection or disposal action for the utility assets settles once with a receipt - they are generic storage rows (results: FS-04 Medium - neither utility can be rebuilt after sale)',
    );
    await expect(
      office.getByRole('region', { name: 'Utility workshop' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay a winter and show the refusals prevented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a winter or of the refusals it prevented',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tank, trough or herd id appears; troughs and water points are picked by name with their freeze state.', async ({
    page,
  }) => {
    await startFarm(page);
    await water(page);
    test.fail(
      true,
      'gap: water rows print raw field and source ids in mono, and no trough or water-point picker shows names with freeze state',
    );
    await noEngineIds(page);
  });

  test("Litres are bounded to the tank's remaining capacity and default toward the next tier, with $/L shown while the slider moves.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The delivery review already prints the headroom the tank can take.
    await expect(office.getByText(/Max .* L · tank after/i)).toBeVisible();
    test.fail(
      true,
      'gap: there is no litres slider, so it cannot be bounded, defaulted to the next tier or show a live $/L - the form is a plain litres number (results: the 2,000 L gate is a constant, not the persisted tank capacity - FS-01)',
    );
    await expect(office.getByRole('slider', { name: /litres/i })).toBeVisible();
  });

  test('A pending delivery is visible on the tank card and blocks a second order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Delivery review')).toBeVisible();
    test.fail(
      true,
      'gap: FuelDeskView omits the pending delivery, so no pending-delivery state is shown on the tank card and no second order is refused with context',
    );
    await expect(office.getByText(/delivery already claimed/i)).toBeVisible();
  });

  test('The order and heat dialogs end in a receipt with paid $/L, arrival slot or freeze before/after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Water service')).toBeVisible();
    test.fail(
      true,
      'gap: no order or trough-heat dialog exists, so no receipt with paid $/L, arrival slot or freeze before/after is produced',
    );
    await expect(
      office.getByRole('region', { name: 'Order receipt' }),
    ).toBeVisible();
  });

  test('A test asserts a trough heat lowers the freeze fraction while a failed system stays failed until repaired.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: no trough heat can run and no failed water system is projected, so the two halves of the claim cannot be observed (results: a heated trough sets the freeze fraction to zero, and FS-02 delays the failure state)',
    );
    await expect(
      office.getByRole('region', { name: 'Trough heat receipt' }),
    ).toBeVisible();
  });
});
