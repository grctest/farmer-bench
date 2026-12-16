import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Winter wheat - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the autumn plan board ("Winter wheat:
 * plants now, harvests next summer"), the Field card through dormancy, the
 * year-boundary recap card and the summer harvest banner.
 *
 * Analysis (Partially supported): the new WinterWheatCard gives a standing
 * wheat field a labelled vernalization gauge, hours-of-requirement with a
 * basis line, photoperiod and a named harvest window, but the year-boundary
 * recap, carried cost, Feekes strip, heading-spray decision, straw lot and DON
 * effect are still absent, and the harvest-year offset comes from the crop
 * catalog while the horizon notice is only a pointer to `get_field_status`.
 *
 * Results (prompt_results/entity-readiness/crops/winter-wheat): partially
 * functional; findings 1 critical, 2 high, 6 medium, 4 low - the year_offset 1
 * harvest is unreachable in the default 365-day horizon while planting is
 * allowed (WW-01), the seed SKU is priced 28x above maximum gross revenue
 * (WW-02), the whole-field window end ordinal omits the year offset so even a
 * 730-day harvest is refused (WW-03) and the zoned path ignores the harvest
 * window (WW-04); economic result not established.
 */
const prompt = loadPrompt('plan-prompt/crops-04-winter-wheat.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The plant action dialog for winter wheat. */
async function plantWheat(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office
    .getByRole('button', { name: /^Plant Winter wheat/ })
    .first()
    .click();
  const plant = page.getByRole('dialog').last();
  await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
  return plant;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands before planting that winter wheat harvests in the next year.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The GDD target is printed, but with a bare `d` for days.
    await expect(office.getByText('1650d')).toBeVisible();
    test.fail(
      true,
      'gap: maturity is mislabeled as days (1,650 C-days prints as "1650d") and the guide carries no two-year note; the commitment card only appears once wheat is already standing. The catalog harvest is Jul 5-20 with year_offset 1 and HARVEST_HORIZON_REQUIREMENTS.winter_wheat is 730 days, while WW-01 lets a 365-day run plant it anyway',
    );
    await expect(office.getByText(/harvests next (year|summer)/i)).toBeVisible();
  });

  test('The year-boundary recap shows the growing field, its cost so far and its expected harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Crop desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the year boundary is handled for money and work orders but not for living stands - there is no stand recap, no carried-cost line and no "still growing next year" tag. WW-01: in the default 365-day horizon the harvest is unreachable while committed capital is stranded',
    );
    await expect(office.getByText(/carried cost/i)).toBeVisible();
  });

  test('The Field card survives the boundary with its stand, stage and history intact.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: /Stand & replant/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the stand card shows stand, crust, population, water and pest but no dormancy, winterkill or frost-heave state, and no carried history across the boundary; the stand itself does persist across Day 365 (advanceFieldCrop expires only perennials)',
    );
    await expect(office.getByText(/dormant/i).first()).toBeVisible();
  });

  test('Vernalization appears as a progress meter with a plain-language explanation of failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Crop guide' })).toBeVisible();
    test.fail(
      true,
      'gap: the meter exists only on a standing wheat field, and it states a shortfall without the consequence - no "will it flower?" state, warm-winter warning or salvage option. The engine requires 600 chilling hours and holds the stage at vegetative until they accrue',
    );
    await expect(office.getByText('Vernalization chilling')).toBeVisible();
    await expect(office.getByText(/will it flower/i)).toBeVisible();
  });

  test('The Feekes 10.5.1 spray window is discoverable and its effect on Fusarium/DON is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only six generic growth bands exist - no Feekes strip, no heading marker, no suppression estimate and no Fusarium/DON explanation before booking a spray. WW-06: CROP_SPRAY_WINDOWS covers barley, dry bean and potato but not winter wheat, so no window alert can fire; WW-13: no Feekes marker is persisted and timing uses predictedFloweringDay',
    );
    await expect(office.getByText(/Feekes 10\.5\.1/)).toBeVisible();
  });

  test('Straw and grain appear as separate lots and separate ledger lines.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: straw is a generic storage row among many, with no bale/leave choice, no lot card and no separate ledger line. The engine mints L-<order>-STRAW (straw-bedding) at harvest with STRAW_BEDDING_CENTS_PER_KG, separate from the grain lot',
    );
    await expect(office.getByText(/straw/i).first()).toBeVisible();
  });

  test('A wet harvest shows sprout damage and DON as grade and dollar effects.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: DON is never named for wheat (only barley carries donRiskPct) and sprout damage is not priced as a grade or dollar effect on the readiness card. The engine already grades sprout damage and DON at harvest (sample grade at DON risk >= 50) and applies the 16% severe moisture gate',
    );
    await expect(office.getByText(/DON/).first()).toBeVisible();
  });

  test('The planting dialog shows the two-year cash-flow split with both years named, and ends in a receipt that repeats it; no raw tool name or id appears on any wheat surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantWheat(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no plant case in the deal block and the receipt rows are generic details - neither names the two years or repeats the split, although the plant result already carries harvestYearOffset and requiresMultiYear',
    );
    await expect(plant.getByText(/this year/i)).toBeVisible();
    await expect(plant.getByText(/next year/i)).toBeVisible();
  });

  test('The N split is bounded and defaulted, and each top-dress amount is unit-labelled (lb/ac) with its date window.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantWheat(page);
    await plant.getByText('More options').click();
    await expect(plant.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: the fertilize action is one product and one rate - there is no N split plan, no bounded default and no top-dress amount with a lb/ac unit and date window. The engine already returns a 90 lb/ac small-grain recommendation with a 60/40 pre-plant/boot split',
    );
    await expect(plant.getByText(/top-dress/i)).toBeVisible();
    await expect(plant.getByText(/lb\/ac/)).toBeVisible();
  });

  test('The boundary recap is escapable, returns focus, and a missing vernalization or DON value reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Crop guide' })).toBeVisible();
    test.fail(
      true,
      'gap: no boundary recap exists; the winter wheat card is honest with "not published" but there is no dialog to escape or return focus to',
    );
    const recap = page.getByRole('dialog', { name: /year boundary/i });
    await expect(recap).toBeVisible();
    await expect(recap.getByRole('button', { name: /Keep farming/ })).toBeVisible();
  });

  test('The vernalization meter and Feekes strip pair colour with stage text and a number, are axe-clean, and stack without overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: without a wheat stand neither the vernalization meter nor a Feekes strip exists; the standing-field gauge carries a number but no stage text',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('progressbar')
        .first(),
    ).toBeVisible();
  });

  test('A test names the behaviour: a field planted in autumn survives the boundary with its carried cost and harvest window shown in the recap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Crop desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no recap to show the carried cost and harvest window - the field observation publishes neither the harvest window nor the year offset, and WW-03 makes the whole-field year-1 window arithmetic refuse even the correct July date',
    );
    await expect(office.getByText(/carried cost/i)).toBeVisible();
    await expect(office.getByText(/harvest window/i).first()).toBeVisible();
  });
});
