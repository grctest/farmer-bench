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
 * Consequence audit: potato - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk potato card (stage, GDD,
 * blight pressure, frost risk, harvest window), the cellar card (temperature,
 * humidity, days held, grades), the cure dialog, the spray planner, the
 * machine-binding check, and the sale gate for processor, food hub and CSA.
 *
 * Analysis (Partially supported): the root-lot storage passport already names
 * the 4-10 °C band, a cure sentence and the 10-30 day window, and a blight pest
 * chip exists, but the potato field card, cure forecast, cellar 30-day loss
 * projection, machine binding and processor/food-hub/CSA gate are missing, and
 * the harvest gauge talks about drying tubers like grain.
 */
const prompt = loadPrompt('consequences/crops/12-potato.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Storage desk (cellar) open. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card shows blight pressure and frost risk before the tubers are lost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: blight is only a pest-pressure chip and frost risk has no field row - neither is tied to the tuber loss or a spray window.',
    );
    await expect(office.getByText(/blight/i).first()).toBeVisible();
    await expect(office.getByText(/frost/i).first()).toBeVisible();
  });

  test('The cellar card shows days held, temperature and the 30-day loss projection.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText(/Structures:/)).toBeVisible();
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: the cellar board has no forward view - cumulative storage loss exists but no 30-day projection, rot share or mixed-bin risk is shown.',
    );
    await expect(storage.getByText(/30-day loss/i)).toBeVisible();
  });

  test('A sample or bruised lot earns less at processor, food hub and CSA alike.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: the grade matrix that decides pay/discount/refuse at processor, food hub and CSA is engine-side and never displayed.',
    );
    await expect(
      storage.getByRole('region', { name: /grade matrix|outlets/i }),
    ).toBeVisible();
  });

  test('Cure, sort and cool-cellar recovery are charged once and leave residual damage visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: no cure/sort/cool recovery record reconciles a single charge against residual rot or bruise damage.',
    );
    await expect(storage.getByText(/residual damage/i)).toBeVisible();
  });

  test('Rotation pressure, cellar state and the plow obligation survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: no plow-obligation or cellar-state carry line exists across the year boundary; rotation history is current-run only.',
    );
    await expect(office.getByText(/plow obligation/i)).toBeVisible();
  });

  test('Cure days are bounded to 10-14 with the 13-16 °C band visible and a default.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: the cure forecast is projected but untyped and unread, and there is no cure-days control with the 13-16 °C band or a default.',
    );
    await expect(office.getByText(/13-16 °C/)).toBeVisible();
    const cureDays = office.getByRole('spinbutton', { name: /cure days/i });
    await expect(cureDays).toBeVisible();
    await expect(cureDays).toHaveAttribute('max', '14');
  });

  test('Cellar temperature and humidity are bounded with in-band defaults and unit-labelled controls.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: temperature, humidity, clamp condition and hold days are Manual-only inputs of store_root_crop, with no Guided Farm card.',
    );
    await expect(
      storage.getByRole('spinbutton', { name: /temperature/i }).first(),
    ).toBeVisible();
    await expect(
      storage.getByRole('spinbutton', { name: /humidity/i }).first(),
    ).toBeVisible();
  });

  test('A machine the field cannot use is disabled with its scope reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.locator('button[data-game-action="harvest"]').first().click();
    const action = page.getByRole('dialog').last();
    await expect(
      action.getByRole('heading', { name: 'Harvest a field' }),
    ).toBeVisible();
    const machine = action.getByRole('combobox', { name: 'Machine' });
    await expect(machine).toBeVisible();
    test.fail(
      true,
      'gap: every machine is selectable regardless of crop scope - a planter or corn header for potatoes is neither disabled nor explained.',
    );
    await expect(
      action.getByRole('option', { name: /planter/i }),
    ).toBeDisabled();
  });

  test('The 30-day loss projection is labelled an estimate and the sale ticket shows the settled grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await expect(storage.getByText('LOT PASSPORT')).toBeVisible();
    test.fail(
      true,
      'gap: there is no 30-day loss projection to label, and no potato sale ticket with a settled grade.',
    );
    await expect(storage.getByText(/estimate/i).first()).toBeVisible();
    await expect(storage.getByText(/settled grade/i)).toBeVisible();
  });

  test('The cellar board has no horizontal overflow at 360 px and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const storage = await storageDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Storage desk has a serious axe violation (label-content-name-mismatch) and there is no cellar board with a 30-day loss view to check.',
    );
    await axeClean(page, { dialog: true });
    await expect(storage.getByRole('region', { name: /cellar/i })).toBeVisible();
  });
});
