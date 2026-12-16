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
 * Consequence audit: soybean - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk soybean field page (stage,
 * pods, moisture, N), the rotation-credit card that previews the 40 lb/ac N
 * credit and +2% quality for the successor, the pollination card with hive
 * proximity, the harvest card with combine speed, the food-grade gate and the
 * grain bin page.
 *
 * Analysis (Partially supported): the Crop desk already carries pollination
 * shortfall and bloom-spray hive hazard, soil-water, pest and stand readings,
 * the N planner prints legume and residue credits, and harvest readiness labels
 * its moisture estimate, but the 40 lb/ac rotation credit, the food-grade
 * identity gate, the combine-speed shatter trade-off and the Sep 25-Nov 15
 * harvest window have no surface, and the soybean shatter number the engine
 * already computes is never read.
 *
 * Results (prompt_results/consequences/crops/03-soybean): overall Partially
 * functional; gates 2-3 and 7-10 pass (1 with one boundary gap; 4-6 partial);
 * findings 2 high, 3 medium, 1 low - the harvest window is advisory for
 * soybean (SB-H1), unharvested soybean is invisible to carryover, rotation and
 * alerts (SB-H2), termination erases a standing failure for free (SB-M1) and
 * the IP premium is not conditioned on realized grade/moisture (SB-M2).
 */
const prompt = loadPrompt('consequences/crops/03-soybean.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the harvest action from the dock and return its dialog. */
async function harvestDialog(page: Page): Promise<Locator> {
  await page.locator('button[data-game-action="harvest"]').first().click();
  const action = page.getByRole('dialog').last();
  await expect(
    action.getByRole('heading', { name: 'Harvest a field' }),
  ).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The rotation card shows the 40 lb/ac credit and +2% quality as pending, posted or void.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    // The desk is honest today: it says the credit ledger is not published.
    await expect(
      office.getByText(/legume N credit ledger/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: SB-H2 - no rotation-credit card exists: the N planner prints a zero legume credit and the timeline says the ledger is not published; unharvested soybean is invisible to rotation, and there is no pending/posted/void status, source or successor field even though the 40 lb/ac legume credit (44.834 kg/ha) and the x1.02 successor bonus are live in the engine',
    );
    await expect(
      office.getByRole('region', { name: /rotation credit/i }),
    ).toBeVisible();
    await expect(office.getByText('40 lb/ac N')).toBeVisible();
    await expect(office.getByText(/\+2% quality/)).toBeVisible();
  });

  test('The harvest card shows the shatter trade-off before the combine speed is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: SB-M3 - harvest readiness is moisture-only: the engine shatter bushels (0.5 bu/ac per point below 11%, factor floored at 0.5) and limiter are never read, and there is no combine speed to commit',
    );
    await expect(office.getByText(/shatter/i).first()).toBeVisible();
    // The documented shatter rule: 0.5 bu/ac per point below 11% moisture.
    await expect(office.getByText(/0\.5 bu\/ac/).first()).toBeVisible();
    await expect(office.getByText(/combine speed/i)).toBeVisible();
  });

  test('A bloom spray near hives shows the pollination hazard.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 4 (Partial) - the hazard is only a risk chip when the engine publishes a bloom-spray event; there is no pollination card with required hives (0.25 hives/acre, light sensitivity) or a book-hives/adjust-spray action',
    );
    await expect(office.getByText(/pollination/i).first()).toBeVisible();
    await expect(office.getByText(/hive distance/i)).toBeVisible();
  });

  test('A food-grade lot cannot be relabelled after a moisture or grade failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: SB-M2 - there is no food-grade identity gate: the grain sale gate carries contract, PHI, traceability, moisture, sample grade and buyer test only, the IP premium is not conditioned on realized grade/moisture, so a relabel cannot be refused',
    );
    await expect(office.getByText(/food.grade/i).first()).toBeVisible();
  });

  test('The credit and the pathogen pressure survive the year boundary without double-posting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: SB-H2 and Gate 5 (Partial) - there is no N-credit ledger line to carry and no pathogen-pressure carry line; prior seasons are current-run only, so double-posting cannot be prevented',
    );
    await expect(office.getByText(/year boundary/i)).toBeVisible();
    await expect(office.getByText(/double.post/i)).toBeVisible();
  });

  test('Combine speed is a bounded, mph-labelled slider with a default, and its shatter estimate updates before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await harvestDialog(page);
    // Harvest does take a real machine picker and an operator.
    await expect(action.getByRole('combobox', { name: 'Machine' })).toBeVisible();
    await expect(action.getByRole('combobox', { name: 'Operator' })).toBeVisible();
    test.fail(
      true,
      'gap: SB-M3 - harvest takes only machine and operator: no mph-labelled combine-speed slider, no advisory default and no shatter estimate updating before Confirm',
    );
    await expect(
      action.getByRole('slider', { name: /combine speed/i }),
    ).toBeVisible();
  });

  test('The harvest dialog ends in a receipt that keeps the lot, grade, moisture, shatter line and credit status on screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await harvestDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: SB-H1 - the harvest dialog is a generic tool form: its preview keeps no lot, grade, moisture, shatter line or credit status, and the Sep 25-Nov 15 window is advisory rather than a gate',
    );
    await expect(action.getByText(/shatter/i)).toBeVisible();
    await expect(action.getByText(/credit status/i)).toBeVisible();
  });

  test('A value the engine has not published (drydown, hive distance, an unposted credit) reads "not published" or "pending", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The honest unavailable states are already in words.
    await expect(
      office.getByText('No stage or GDD reported for this field.'),
    ).toBeVisible();
    await expect(
      office.getByText('No next-crop rotation verdict published.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the field does say "not published" for GDD and rotation, but a missing bin moisture renders nothing instead of "not measured", and an unposted credit has no "pending" state',
    );
    await expect(office.getByText(/not measured|not tested/).first()).toBeVisible();
  });

  test('The field page, harvest dialog and sale gate have no horizontal overflow at 360 px and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await office.getByRole('button', { name: 'Close', exact: true }).click();
    await harvestDialog(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no sale gate dialog on the Crops desk to open; only the generic harvest form exists',
    );
    await expect(
      page.getByRole('region', { name: /sale gate/i }),
    ).toBeVisible();
  });

  test('A dialog test names the trap: Escape from the harvest dialog returns focus to the harvest card with the draft intact.', async ({
    page,
  }) => {
    await startFarm(page);
    const opener = page.locator('button[data-game-action="harvest"]').first();
    await opener.focus();
    await opener.press('Enter');
    const action = page.getByRole('dialog').last();
    await expect(
      action.getByRole('heading', { name: 'Harvest a field' }),
    ).toBeVisible();
    const machine = action.getByRole('combobox', { name: 'Machine' });
    await machine.selectOption({ index: 1 });
    const picked = await machine.inputValue();
    await page.keyboard.press('Escape');
    // Escape does not silently throw the draft away: it asks, and keeping the
    // edit keeps the chosen value.
    const guard = action.getByRole('alert');
    await expect(guard).toContainText('Discard your changes?');
    await guard.getByRole('button', { name: 'Keep editing' }).click();
    await expect(machine).toHaveValue(picked);
    await page.keyboard.press('Escape');
    await guard.getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});
