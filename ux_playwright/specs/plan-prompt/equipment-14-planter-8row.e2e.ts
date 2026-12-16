import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * 8-row planter - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Plant" card on a field when the window
 * opens, with crop recommendation and a readiness checklist (tractor, seed,
 * calibration, trafficability); a Planting Wizard; a "Stand check" card after
 * emergence.
 *
 * Analysis (Partially supported): planting is a first-class Guided chore (a
 * curated Plant action with seed-lot options, field conditions, a full machine
 * dossier with power and calibration boards, and a stand/replant card), but the
 * planting window, a single readiness checklist, calibration consequences at
 * the point of planting and factory-option effects are scattered across four
 * desks or absent entirely.
 *
 * Results (prompt_results/entity-readiness/equipment/planter-8row): partially
 * functional; stages 1-3, 6-7, 9 and 11 pass, stage 4 is partial (PL-F01 a new
 * planter is calibration-overdue from day 0), stage 5 partial (PL-F02 capacity
 * absent from the observation), stage 8 partial, stage 10 partial (PL-F03 a
 * used unit's NAV basis is the new catalog price), stage 12 not verifiable;
 * findings 3 medium and 3 low (PL-F04 cold multiplier 4, PL-F05 no annual
 * six-night cap, PL-F06 unreachable lay-up request).
 */
const prompt = loadPrompt('plan-prompt/equipment-14-planter-8row.md');

/**
 * The Equipment desk with the opening 8-row planter selected. The opening
 * farm owns one, so its condition, service, calibration and power sections
 * are real surfaces a planting test can stand on.
 */
async function planter(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.getByRole('button', {
    name: 'Select machine Planter (8-row)',
  });
  await expect(row).toBeVisible();
  await row.click();
  await expect(
    office.getByRole('region', { name: 'Dossier for planter_8row' }),
  ).toBeVisible();
  return office;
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
  test('A student can plant a field without reading JSON or a tool name.', async ({
    page,
  }) => {
    await planter(page);
    // The curated Plant chore names the field picker and its steps in words.
    const action = await openTool(page, 'Plant a crop');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByText('Plant a crop').first()).toBeVisible();
  });

  test('The readiness checklist covers tractor power, seed, calibration, trafficability and planter condition.', async ({
    page,
  }) => {
    const office = await planter(page);
    // Two of the five readiness sources are real on the planter's dossier.
    await expect(
      office.getByRole('region', { name: 'Power check' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Calibration' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Service' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: readiness is split across four screens - power on Equipment, seed on Crops, calibration on Equipment, trafficability on Fields - and no single checklist assembles them with a per-field window',
    );
    await expect(
      office.getByRole('region', { name: 'Readiness checklist' }),
    ).toBeVisible();
  });

  test('An overdue calibration produces a visibly worse stand and a clear cause-and-fix link.', async ({
    page,
  }) => {
    const office = await planter(page);
    await expect(
      office.getByRole('region', { name: 'Calibration' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the calibration consequence stops at the Equipment desk - the stand card never links a below-target stand to an overdue planter calibration, so there is no cause-and-fix link; PL-F01 (NEW-CAL-DEBT) also makes a brand-new planter overdue from day 0 (no calibrationDays stamp), so the first planting takes UNCALIBRATED_SEED_ERROR_PCT and the uneven-emergence penalty until the 1 h calibration runs',
    );
    await expect(office.getByText(/Population error likely/)).toBeVisible();
  });

  test('The preview shows acres, seed, hours, diesel, cost and expected stand before confirming.', async ({
    page,
  }) => {
    await planter(page);
    const action = await openTool(page, 'Plant a crop');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no plant-specific preview lines are published - the generic dry run has no acres, seed units, hours, diesel, cost or expected stand summary',
    );
    await expect(action.getByText(/expected stand/i)).toBeVisible();
  });

  test('Planting a no-till field or an underpowered tractor is refused with a plain reason.', async ({
    page,
  }) => {
    const office = await planter(page);
    test.fail(
      true,
      'gap: the planting form never compares tractor hp, and the trafficability and no-till gates are not pre-checked on it - a refusal can only arrive from the engine after submit',
    );
    await expect(office.getByText(/needs more horsepower/i)).toBeVisible();
  });

  test('Factory options show their price, weight and field effect.', async ({
    page,
  }) => {
    await planter(page);
    // Engine authority (stage 9): the no-till coulter is a real priced option
    // (45,000 c, 250 kg) and its price folds into the purchase exactly once.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const bought = await submitTurn(request, sessionId, [
        {
          name: 'buy_machine',
          args: { equipmentId: 'planter_8row', options: ['no_till_coulter'] },
        },
      ]);
      expect(
        bought.ok,
        `the no-till coulter should be orderable: ${bought.code}`,
      ).toBe(true);
      const details = bought.results[0]?.details ?? {};
      expect(details['equipmentId']).toBe('planter_8row');
      expect(details['optionsPriceCents']).toBe(45_000);
      expect(details['purchasePriceCents']).toBe(1_845_000);
      const after = await sessionDetail(request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the option is charged once with the machine',
      ).toBe(1_845_000);
    } finally {
      await stopSession(request, sessionId);
    }
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Buy equipment' }).first().click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action).toBeVisible();
    await action.getByText(/More options/).click();
    const options = action.getByRole('group', { name: 'Factory options' });
    await expect(
      options.getByRole('checkbox', { name: 'No-till coulter' }),
      'the option is offered by name',
    ).toBeVisible();
    test.fail(
      true,
      'gap: factory options list only a name - no price, weight or field-effect note sits beside each option, and the preview shows no stand comparison with and without',
    );
    await expect(options.getByText(/weight/i)).toBeVisible();
  });

  test('Every planted acre is inspectable in the field map and records.', async ({
    page,
  }) => {
    const office = await planter(page);
    test.fail(
      true,
      'gap: no planted-acres map and no planting log per acre are available - the Zone board is a generic zone table and records list work orders by status',
    );
    await expect(
      office.getByRole('region', { name: 'Field stand map' }),
    ).toBeVisible();
  });

  test('Retrying a rejected pass does not double-plant or double-charge.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or field/seed id appears in the wizard; fields, seeds and tractors are named pickers.', async ({
    page,
  }) => {
    await planter(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as planter_8row, and the seed picker labels lots by product and lot id - no wizard with named field, seed and tractor pickers exists',
    );
    await noEngineIds(page);
  });

  test('Population and depth are bounded to their ranges, unit-labelled (seeds/ac, in) and defaulted to the crop recommendation.', async ({
    page,
  }) => {
    await planter(page);
    const action = await openTool(page, 'Plant a crop');
    await action.getByText(/More options/).click();
    const population = action.getByRole('spinbutton', {
      name: 'Population factor',
    });
    const depth = action.getByRole('spinbutton', {
      name: 'Planter depth (in)',
    });
    // The controls are real and bounded by the tool schema.
    await expect(population).toBeVisible();
    await expect(population).toHaveAttribute('min', '0.5');
    await expect(population).toHaveAttribute('max', '1.5');
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('min', '0');
    await expect(depth).toHaveAttribute('max', '12');
    test.fail(
      true,
      'gap: population is a bare factor with no seeds/ac unit and neither stepper is defaulted to a crop recommendation (the recommendation is not shown beside them)',
    );
    await expect(
      action.getByRole('spinbutton', { name: /seeds\/ac/i }),
    ).toBeVisible();
  });

  test('The preview shows acres, seed, hours, diesel, cost and expected stand (labelled a forecast) before Plant.', async ({
    page,
  }) => {
    await planter(page);
    const action = await openTool(page, 'Plant a crop');
    test.fail(
      true,
      'gap: no preview labels an expected stand a forecast - the engine publishes establishment factors but the stand card is post-emergence only',
    );
    await expect(action.getByText(/forecast/i).first()).toBeVisible();
  });

  test('Unknown seed stock reads "stock unknown", never as plenty, and every amber readiness row is an action link.', async ({
    page,
  }) => {
    const office = await planter(page);
    test.fail(
      true,
      'gap: no seed-on-hand chip and no readiness rows exist, so unknown stock cannot read "stock unknown" and no amber row can be a link',
    );
    await expect(office.getByText(/stock unknown/i)).toBeVisible();
  });

  test('The pass ends in a planted receipt with a plant-another action.', async ({
    page,
  }) => {
    await planter(page);
    test.fail(
      true,
      'gap: no planted receipt with a plant-another action is rendered - the generic receipt carries no planting lines',
    );
    await expect(
      page.getByRole('button', { name: /Plant another field/ }),
    ).toBeVisible();
  });

  test('At 360 px the wizard has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    const office = await planter(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Planting Wizard does not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Planting Wizard' }),
    ).toBeVisible();
  });
});
