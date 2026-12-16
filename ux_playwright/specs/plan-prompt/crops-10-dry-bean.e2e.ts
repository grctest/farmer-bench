import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Dry beans - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the late-spring plan board with a rotation
 * warning, the dryer control card, the Harvest banner and the Market desk.
 *
 * Analysis (Partially supported): the engine models the 35 °C bean drying
 * ceiling, the shared Sclerotinia pressure with sunflower, a food-grade
 * contract and split/foreign-matter docks, and the harvest card shows the
 * moisture band, but dry-bean lots settle in pounds and the dryer tool refuses
 * any non-bushel lot, the air temperature is engine-owned rather than a player
 * dial, and Sclerotinia pressure, splits and the 40 lb/ac N story never reach a
 * player surface.
 *
 * Results (prompt_results/entity-readiness/crops/dry-bean): partially
 * functional; findings 2 high, 4 medium, 4 low - dry_batch and the Night dryer
 * refuse pound dry-bean lots so the 35 C ceiling is unreachable (DRY-01), the
 * seed SKU costs $1,050/ac against a $700/ac gross ceiling (DRY-02), zoned
 * growth bypasses every quality channel (DRY-03) and zoned harvest omits the
 * Sclerotinia branch (DRY-04).
 */
const prompt = loadPrompt('plan-prompt/crops-10-dry-bean.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The Storage desk, which owns the bins and dryer. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands the 35 °C drying ceiling and why it matters.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the 35 °C bean ceiling is modelled in the drying engine but no surface states it - the dryer form has no air-temperature field at all. DRY-01: pound dry-bean lots are refused by both dry_batch and the Night dryer, so the ceiling and its heat-damage branch are unreachable.',
    );
    await expect(office.getByText(/35 °C/).first()).toBeVisible();
  });

  test('Sunflower history visibly raises Sclerotinia pressure before planting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: sclerotiniaPressure is published for dry bean and the shared-host note exists, but neither is rendered - the rotation timeline shows only a generic reason. Dry bean and sunflower share the sclerotinia host group with a 3-year rotation interval, so a sunflower predecessor raises the pressure with a named cause.',
    );
    await expect(office.getByText(/Sclerotinia/i).first()).toBeVisible();
  });

  test('The low 40 lb/ac N target is explained rather than looking like a bug.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop guide' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the nitrogen planner shows MRTN and credits but no crop note says dry beans fix much of their own N and that 40 lb/ac is a deliberate plan (fixation fraction 0.64, suppressed above 60 kg/ha soil N, and excess N halves fruit set above a 1.25 ratio)',
    );
    await expect(office.getByText(/40 lb\/ac/).first()).toBeVisible();
  });

  test('Splits and foreign matter affect the grade ticket with dollars shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: splits and foreign matter price the dock in the engine (dryBeanDockCentsPerLb) but are absent from the saleable-lot observation and the lot card, so the dollar effect is never shown',
    );
    await expect(office.getByText(/foreign matter/i).first()).toBeVisible();
  });

  test('A rejected lot offers feed diversion or contract fallback without minting money.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await office.getByRole('button', { name: 'Market', exact: true }).click();
    test.fail(
      true,
      'gap: the contract book shows signed contracts and max moisture only - a rejection has no reason, no feed diversion and no fallback shown together',
    );
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    await expect(office.getByText(/feed diversion/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or bin id appears on a player surface; bins are chosen by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await storageDesk(page);
    test.fail(
      true,
      'gap: storage records and the lot passport print bin and lot ids in mono as primary labels instead of choosing bins by name',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('combobox', { name: /bin/i }),
    ).toBeVisible();
  });

  test('The air temperature is bounded, unit-labelled (°C) and set below the ceiling by default, and the 35 °C limit is explained rather than silently enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the dryer form exposes only target moisture (8-25, default 15) with no air field; the engine ignores a caller air temperature and uses persisted dryer state',
    );
    const air = office.getByRole('slider', { name: /air temperature/i });
    await expect(air).toHaveAttribute('max', '35');
  });

  test('The dryer card shows moisture, temperature and days held beside the setting, with projected grade and cost before the batch; the batch ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no dryer card - only a generic dry action with a moisture target, so days held, projected grade and cost are not shown before the batch. The storage-sensitive 1.25x rot and the 15% safe band are live engine-side.',
    );
    await expect(office.getByText(/projected grade/i)).toBeVisible();
  });

  test('An unavailable dryer or bin is listed with its reason, and a missing moisture value reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: unavailable dryer/bin reasons and missing moisture readings are not rendered - a pound-denominated bean lot is refused only on submit with NON_GRAIN_LOT (DRY-01)',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('The dryer card is axe-clean, keyboard complete (including the dial), and fits 360 px with 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await storageDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no dryer dial to keyboard-operate; only the Storage desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('slider')
        .first(),
    ).toBeVisible();
  });

  test('A test names the behaviour: setting air above 35 °C surfaces a heat-damage warning and a projected quality loss before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no air setting exists, and maxDryingAirTempC / heatDamageShare are only result details after the batch',
    );
    await expect(office.getByText(/heat damage/i).first()).toBeVisible();
  });
});
