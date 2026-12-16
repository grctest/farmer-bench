import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Irrigation and water equipment - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk pivot tile, the Irrigation
 * plan (field, rate, depth, window), the soil-moisture card, the water system
 * status card, the well and pump cards, the winterisation countdown, the burst
 * repair card, and the stock-water trough card.
 *
 * Analysis (Partially supported): the Water & Energy desk plus the Irrigation
 * pass wizard already cover rights, pivot uniformity, well capacity, drought,
 * winterisation and burst with honest "Not published" states, but the wizard
 * ends at "Open irrigation form" instead of a deal-and-confirm, the stock trough
 * and shared-well spread are thin, and the planner's per-row Irrigate button
 * bypasses the guided preview.
 *
 * Results (prompt_results/consequences/equipment/11-irrigation-and-water-equipment):
 * overall Partially functional; the permit/well gates, energy pricing, stage
 * weights, winterisation/burst, pump-dependent gating and stock water are live;
 * findings 1 high (F1 drought outlet never settles), 2 medium (F2 free
 * uniformity write, F3 unguarded Night burst bill), 3 low.
 */
const prompt = loadPrompt('consequences/equipment/11-irrigation-and-water-equipment.md');

/** Open Water & Energy and the guided Irrigation pass wizard. */
async function openIrrigationWizard(
  page: Page,
): Promise<{ office: Locator; wizard: Locator }> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided irrigation' }).click();
  const wizard = office.getByRole('region', { name: 'Irrigation pass' });
  await expect(wizard).toBeVisible();
  return { office, wizard };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A run without a valid right is refused with the right status named.', async ({
    page,
  }) => {
    await startFarm(page);
    const { office, wizard } = await openIrrigationWizard(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    await expect(wizard.getByText('Pick the field to water.')).toBeVisible();
    await wizard.locator('ul button').first().click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    // Depth is a bounded range with a number fallback.
    const depth = wizard.getByLabel('Irrigation depth in millimetres');
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('min', '0');
    await expect(depth).toHaveAttribute('max', '100');
    for (let step = 0; step < 3; step += 1) {
      const next = wizard.getByRole('button', { name: 'Review' });
      if ((await next.count()) === 0) break;
      await next.click();
    }
    // The review names the water right status in words.
    await expect(wizard.getByText('Water right')).toBeVisible();
    await expect(wizard.getByText('Depth')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard names the right status, but the planner row still bypasses it - its Irrigate button opens the raw action with empty prefill and a disabled row explains itself only in a hover title, with no Renew inline (report; gate 1 proves NO_WATER_RIGHT_CODE and WATER_RIGHT_EXPIRED_CODE refuse at order time)',
    );
    await expect(wizard.getByText(/renew/i).first()).toBeVisible();
  });

  test('Over-watering and under-watering are both shown against a target band.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The field water gauge draws wilting point, current reading and field
    // capacity - the band exists on the field card...
    await expect(
      office.getByText(/Field capacity .* wilting point|Soil water not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the irrigation planner prints a bare soil number with no target band, so the excess side is never priced in mm and kWh - only the deficit is (report; gate 3 bounds soil water to field capacity/saturation and notices over-application)',
    );
    await expect(office.getByText(/excess/i).first()).toBeVisible();
  });

  test('The winterisation countdown and the burst risk are visible before the deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Frost watch exists with the checklist and the burst alert path.
    await expect(office.getByText(/Frost watch/).first()).toBeVisible();
    await expect(
      office.getByText(/Winterisation checklist|winterise|winterisation/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frost card lists due rows and a burst estimate, but the day-280 deadline countdown and the per-system burst exposure before it happens are not shown (report; gate 6 confirms winterisationStatus exposes the day-280 deadline, days until, winterised day and enabling tool)',
    );
    await expect(office.getByText(/burst risk/i).first()).toBeVisible();
  });

  test('A burst blocks the affected fields and its repair window and cost are shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    // Assets list condition and due state; a burst is an alert with its action.
    await expect(
      office.getByText(/Burst pipe flagged|condition|overdue/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a burst is not listed with the fields it blocks, no repair window is tied to those fields, and the repair cost is not shown beside them (report; burst repair is 65,000c once-keyed at Night, but F3: the Night bill has no funds guard)',
    );
    await expect(office.getByText(/fields blocked/i).first()).toBeVisible();
  });

  test('Pump failure visibly cascades to crop, livestock and dairy water.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the well and pump are asset rows with condition and affects, but no view shows one failed well cascading to crop, livestock and dairy water together (report; gate 4 traces pumpDependentOrdersGate to crops, livestock reserves and dairy cooling, with repair_infrastructure_asset as the enabling tool)',
    );
    await expect(office.getByText(/pump failure/i).first()).toBeVisible();
  });

  test('Water, energy, repair and crop sale entries reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no water, energy, repair or crop-sale lines settle once where the player can read them (report; gate 9 finds the Night burst bill once-keyed settlement:burst-irrigation-repair:<field>:<year>)',
    );
    await expect(office.getByText(/energy/i).first()).toBeVisible();
  });

  test('No raw right id, tool name or JSON appears on a player surface; the water right is named by volume and status in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water rights')).toBeVisible();
    // Volume and expiry are already in words...
    await expect(
      office.getByText(/ML left|remaining unknown|No water-right records reported\./).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: water-right rows lead with the raw mono right id; volume and status are secondary rather than the name',
    );
    await expect(office.getByText(/named by volume/i).first()).toBeVisible();
  });

  test('Rate, depth and acres are bounded by well capacity, unit-labelled and defaulted from the field\'s deficit; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await openIrrigationWizard(page);
    await wizard.locator('ul button').first().click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    const depth = wizard.getByLabel('Irrigation depth in millimetres');
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('min', '0');
    await expect(depth).toHaveAttribute('max', '100');
    test.fail(
      true,
      "gap: depth is bounded 0-100 mm but not by the well capacity and not defaulted from the field's deficit; there is no rate input at all and no \"not published\" state (report; F2: inspect_pivot and irrigate_field still accept caller uniformityPct/growthStage although WATER_CALLER_INPUT_HANDLING declares them refused)",
    );
    await expect(wizard.getByText(/rate/i).first()).toBeVisible();
  });

  test('The run dialog shows the deal (mm, litres, energy cost, right margin, cash before → after) before Confirm and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await openIrrigationWizard(page);
    await wizard.locator('ul button').first().click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    for (let step = 0; step < 3; step += 1) {
      const next = wizard.getByRole('button', { name: 'Review' });
      if ((await next.count()) === 0) break;
      await next.click();
    }
    // The preview already shows the estimate lines...
    await expect(wizard.getByText('Estimate volume')).toBeVisible();
    await expect(wizard.getByText('Estimate cost')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard ends at "Open irrigation form" - no cash before -> after block, no right margin, and no in-dialog receipt with "Do another" (the settled receipt is a separate read-only box) (report; F3: the Night burst bill can take cash negative)',
    );
    await expect(wizard.getByText(/right margin/i).first()).toBeVisible();
  });

  test('The run dialog is 360 px overflow-free and axe serious/critical clean, and the right, burst and freeze states read without colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water rights')).toBeVisible();
    // The desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no committed run dialog, and right, burst and freeze states are not paired with words and numbers in one accessible name',
    );
    await expect(office.getByText(/without colour/i).first()).toBeVisible();
  });
});
