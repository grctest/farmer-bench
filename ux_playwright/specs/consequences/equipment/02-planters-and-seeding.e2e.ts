import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openAction, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Planters and seeding - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk planter tiles, the
 * planting wizard (field, seed lot, population, depth, downforce), the stand
 * monitor after emergence, the window strip, the care-due card, the repair
 * shop and the field plan.
 *
 * Analysis (Partially supported): planting already takes a machine, seed lot,
 * population factor and depth through the guided form with an engine dry run,
 * and the stand card shows emerged against target with the engine's replant
 * verdict, but there is no planting wizard with the window strip and soil
 * temperature, no seed-lot contamination flag in the picker, and no priced
 * leave-versus-replant comparison.
 *
 * Results (prompt_results/consequences/equipment/02-planters-and-seeding):
 * overall Partially functional; gates 4 PASS, 5/7/9/10 PARTIAL, 1/2 FAIL for
 * seed-lot contamination and implement cleaning; findings 2 high (P2-01
 * contamination has no producer and no outlet, P2-02 clean_implement
 * unregistered), 4 medium, 1 low.
 */
const prompt = loadPrompt('consequences/equipment/02-planters-and-seeding.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The planting wizard shows window band, soil temperature and expected stand as a labelled estimate before dispatch.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await page.keyboard.press('Escape');
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The stand card exists, but soil facts live on a separate card and the
    // stand is only reported after emergence.
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: no planting wizard - plant is a generic action dialog with no field summary, seed-lot card, window band or final review; soil temperature and moisture live in a separate field-conditions card, and the expected stand is never shown before confirm (report; gate 6 observes the window and cold seedbed engine-side, V7 folds the 12% calibration error into the stand)',
    );
    await expect(office.getByText(/soil temperature/i).first()).toBeVisible();
    await expect(office.getByText(/expected stand/i).first()).toBeVisible();
    await expect(office.getByText(/window band/i).first()).toBeVisible();
  });

  test('Calibration state changes seed-rate error and fuel visibly, not just a status chip.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*Planter/i })
      .first()
      .click();
    const calibration = office.getByRole('region', { name: 'Calibration' });
    await expect(calibration).toBeVisible();
    // The board already names the consequence of a stale planter calibration
    // in words - population off target and extra fuel - or says why not.
    await expect(
      calibration
        .getByText(
          /Seeding population runs off target|calibration interval is not published/i,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: calibration renders as an ordinal chip with a due date and a consequence sentence; no seed-rate error or fuel number changes with the ordinal, and the plant form never shows the calibration at all (report; V7 proves UNCALIBRATED_SEED_ERROR_PCT = 12% reaches the stand, gate 6 fires PLANTER_UNCALIBRATED, but the UI never quotes it)',
    );
    await expect(calibration.getByText(/seed-rate error/i).first()).toBeVisible();
    await expect(calibration.getByText(/12%/).first()).toBeVisible();
  });

  test('A thin or contaminated stand is traceable from the field card to the crop lot and the buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The stand card compares emerged against target and keeps the engine
    // verdict, and seed lots are listed beside it.
    await expect(office.getByText('Stand & replant')).toBeVisible();
    await expect(office.getByText(/Engine verdict:/).first()).toBeVisible();
    await expect(office.getByText('Seed lots & population')).toBeVisible();
    test.fail(
      true,
      'gap: the stand card stops at emerged versus target and the seed lots are a separate inventory list; no chain links a thin or contaminated stand from the field card through the crop lot to the buyer (report; P2-01: no code writes SeedLotState.contamination and seedLotExitGate has no outlet caller)',
    );
    await expect(office.getByText(/traceable/i).first()).toBeVisible();
    await expect(office.getByText(/contamination/i).first()).toBeVisible();
  });

  test('Replant is priced with seed, fuel and expected gain, and the first loss stays on the record.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const replant = office.getByRole('button', { name: /^Replant / }).first();
    await expect(replant).toBeVisible();
    await expect(
      office.getByText('Costs a second planting pass.').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: replant is a bare button that passes only field_id - no seed, fuel or expected gain is priced, and the original stand loss is not kept on the record beside it (report; V14 proves replantEconomics is priced engine-side, but the dialog never shows it)',
    );
    await expect(office.getByText(/expected gain/i).first()).toBeVisible();
    await expect(office.getByText(/first loss/i).first()).toBeVisible();
  });

  test('Seed consumption, repair and sale reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown shows bucket totals, not seed-consumption, repair or planter-sale lines that can be read as settling once; the journal dedupe line is the only once-only stamp (report; gate 9 PASS for the seed and repair postings, but P2-03: cancelling an active plant order loses dispatch-consumed seed with no reversal)',
    );
    for (const line of [/seed/i, /repairs?/i, /sale/i]) {
      await expect(office.getByText(line).first()).toBeVisible();
    }
  });

  test('Field, seed lot and planter are pickers; a short or contaminated lot is flagged in the wizard before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    // Field and machine are real selects in the form.
    await expect(action.locator('select[data-field]').first()).toBeVisible();
    await expect(action.getByLabel('Machine')).toBeVisible();
    // The seed lot is an optional free-form input, not a picker with flags.
    await expect(action.getByText(/seed lot/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the seed-lot field is a plain input - SeedLotView already carries contamination kind and share, but the option shows no short or contaminated flag before confirm (report; V8 keeps seed consumption once at dispatch, P2-01 means no contaminated lot can even exist)',
    );
    await expect(action.getByText(/contaminated lot/i).first()).toBeVisible();
  });

  test('Population (seeds/ac) and depth (cm/in) are bounded, unit-labelled, defaulted from planter and crop and honour the unit toggle.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    // What exists is bounded and unit-labelled: a population *factor* and a
    // depth in inches.
    const population = action.getByLabel(/Population factor/i);
    await expect(population).toBeVisible();
    await expect(population).toHaveAttribute('min', '0.5');
    await expect(population).toHaveAttribute('max', '1.5');
    const depth = action.getByLabel(/Planter depth/i);
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('max', '12');
    test.fail(
      true,
      'gap: depth is inches only (no cm/in toggle), allowed to 12 in while the engine refuses above 10, population is a 0.5-1.5 multiplier rather than seeds/ac inside the crop band, and downforce is not an input at all (report; gate 3 clamps the population factor response to 0.35..1 and the depth factor to 0.35..1)',
    );
    await expect(action.getByText(/seeds\/ac/i).first()).toBeVisible();
    await expect(action.getByRole('button', { name: /cm|in\b/i }).first()).toBeVisible();
  });

  test('The wizard shows expected stand as a labelled range, not a settled number, and the receipt shows the stand estimate and seed consumed.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no stand estimate is shown as a labelled range, and no receipt reports the stand estimate or the seed consumed; the shared receipt carries money lines only (report; V6 writes cropStand yield potential at completion and gate 9 settles the seed at dispatch once)',
    );
    await expect(action.getByText(/expected stand/i).first()).toBeVisible();
    await expect(action.getByText(/labelled range/i).first()).toBeVisible();
  });

  test('The planting wizard fits 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // The generic plant dialog is the closest surface: it must be clean and
    // fit a phone width today.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no dedicated planting wizard; the generic plant dialog never shows an expected stand or a window band',
    );
    await expect(action.getByText(/expected stand/i).first()).toBeVisible();
  });

  test('A thin or contaminated stand is traceable from the receipt to the field card and the crop lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await page.keyboard.press('Escape');
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: the plant receipt is a generic settlement ticket with no stand estimate, so a thin or contaminated stand cannot be traced from it to the field card and crop lot (report; P2-01: contamination is never stamped and the exit gate is never called)',
    );
    await expect(office.getByText(/stand estimate/i).first()).toBeVisible();
  });
});
