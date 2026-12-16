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
 * Consequence audit: fish pond - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Pond desk (pond list and pond card), the
 * water card, the oxygen card, the disease card, the ration card, the harvest
 * work order, and the fish sale gate.
 *
 * Analysis (Partially supported): each pond is a card inside the Animals desk
 * with grow-out progress, health, survival, oxygen, disease, structure, ration,
 * grade, season window and harvest/stock/care buttons, and the generic sale
 * wizard covers fish lots, but there is no Pond desk, no aerate/treat/repair
 * one-taps, no water-shortage readout, no mortality debt, and the harvest form
 * asks for a work order the pond card does not pick.
 *
 * Results (prompt_results/consequences/animals/10-fish-pond): overall
 * Partially functional; findings 0 critical, 0 high, 5 medium, 6 low - the
 * refusal readout omits harvested grade-C lots (F2), grade-C lots have no
 * lawful outlet (F3), pond structure condition never gates production
 * (FISH-N1) and the status readout reports water demand as delivered (F5).
 */
const prompt = loadPrompt('consequences/animals/10-fish-pond.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Stocking above the per-acre cap is refused with a code.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: verification #2 proves the engine refuses overstock with FINGERLING_CAP_EXCEEDED, but with no ponds the pond section renders nothing at all, so no stocking form or coded cap refusal is reachable from the desk',
    );
    await expect(
      office.getByRole('region', { name: /pond/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/cap|overstock/i).first()).toBeVisible();
  });

  test('Water shortage raises stress and mortality and is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: F5 - delivered water and the shortage share are not in the pond projection at all: the status readout reports water demand as if it were delivered (verification #14: waterLPerAcreToday is a constant) and the pond card itself admits delivered water is not published',
    );
    await expect(office.getByText(/water shortage/i)).toBeVisible();
  });

  test('Oxygen below the alert triggers a notice and aeration is a paid recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: verification #6/#8 prove the oxygen alert fires below 60 and aeration is bounded at +30 once per day (ALREADY_AERATED), but the oxygen fact has no Aerate button - aeration is buried behind the action field of the single manage_fish_pond form, and no notice is shown',
    );
    await expect(
      office.getByRole('button', { name: /Aerate/i }),
    ).toBeVisible();
  });

  test('Disease pressure above the alert triggers a notice and treatment is a paid recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: verification #7/#9 prove the engine alerts at disease >= 50 and treatment is bounded at -50 disease/+5 health once per day (ALREADY_TREATED), but the desk colours a UI-invented 30% with no Treat button and no notice',
    );
    await expect(
      office.getByRole('button', { name: /Treat/i }),
    ).toBeVisible();
  });

  test('Harvest requires an active work order and dead fish are refused at sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      "gap: F2 and verification #4 - the harvest form accepts an optional work order the pond card does not pick (WORK_ORDER_REQUIRED/WORK_ORDER_NOT_ACTIVE in the engine), and the dead-stock sale refusal is text-only with no pond sale gate; the refusal readout omits harvested grade-C lots",
    );
    await expect(office.getByText(/work order/i).first()).toBeVisible();
    await expect(office.getByText(/dead/i).first()).toBeVisible();
  });

  test('The grade multiplier is applied at every fish outlet and cannot be relabeled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: F3 - a fish lot is titled "Sell livestock" in the generic wizard, its grade basis is unread, no outlet list applies the multiplier, and grade-C lots have no lawful outlet (verification #11: A >= 85, B >= 70, else C)',
    );
    await expect(office.getByText(/grade multiplier/i)).toBeVisible();
  });

  test('Pond condition, residue and disposal debt survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: NEW-01 - pond residue and mortality/disposal debt have no projection, the stocking basis is never relieved at mortality, harvest or sale, and no year-boundary record is read',
    );
    await expect(office.getByText(/year boundary/i)).toBeVisible();
  });

  test("Stocking is bounded by the per-acre cap and refused out of season with the window shown.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: verification #3 proves the engine refuses out-of-season stocking (pondActionInSeason), but there is no pond card or stocking control, so the season window cannot be shown beside a disabled Stock button',
    );
    await expect(office.getByText(/season window/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /^Stock/ })).toBeDisabled();
  });

  test("The ration control is the three-way choice with each effect shown and `plan` as the default; a new pond's field is a picker with the total capital cost.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the ration is a read-only fact; the three-way choice (plan/under/over) exists only inside the manage_fish_pond tool form, and no pond-build picker prices the capital cost; FISH-N1 means pond condition never gates production',
    );
    const ration = office.getByRole('group', { name: /ration/i });
    await expect(ration).toBeVisible();
    await expect(ration.getByRole('radio', { name: 'Plan' })).toBeChecked();
    await expect(ration.getByRole('radio', { name: 'Under' })).toBeVisible();
    await expect(ration.getByRole('radio', { name: 'Over' })).toBeVisible();
  });

  test('The harvest receipt shows kg and grade, and a dead-stock sale is refused with the dispose path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pond harvest surface exists, so its receipt cannot show kg and grade, and the dead-stock refusal offers no Dispose action; F6 leaves the stocking stamps on the pond after harvest',
    );
    await expect(office.getByText(/\d+ kg/).first()).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Dispose/i }),
    ).toBeVisible();
  });

  test('The pond desk at 360 px has no horizontal overflow and 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await noOverflow360(page, { dialog: true });
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: action buttons are size="sm" at 28 px, below the 44 px stock/harvest target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the stocking and harvest dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and there is no pond to open a stocking or harvest dialog from',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: /^Stock/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^Harvest/ }),
    ).toBeVisible();
  });
});
