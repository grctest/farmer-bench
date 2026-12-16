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
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Pull-type sprayer (60 ft) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Protect crop" card when pest or disease
 * pressure crosses a threshold; a Spray Wizard; a weather-window strip; a
 * pollinator notice card; a residue/PHI calendar chip; a calibration-due
 * banner.
 *
 * Analysis (Partially supported): the sprayer's back half is well built
 * (hygiene card, label reference, calibration board with consequences,
 * pollinator notices, rinsate), but the front half - the decision to spray - is
 * still a bare work-order form: wind, buffer, PHI/REI clocks, bee hazard and
 * applicator certification are never assembled into one pre-flight, and the
 * drift verdict only arrives as a refusal after submit.
 *
 * Results (prompt_results/entity-readiness/equipment/pull-type-sprayer-60ft):
 * partially functional; technical support is source-verified end to end with
 * gaps in stages 4, 5, 6, 8 and 10, and economics are not established; findings
 * 4 medium (WATER-BUFFER-MISSING, NEW-CAL-DEBT, COLD-EXPOSURE-CAP, USED-BASIS)
 * and 3 low (COLD-WEAR-VALUE, DRAIN-ID, RTK-OVERLAP).
 */
const prompt = loadPrompt('plan-prompt/equipment-16-pull-type-sprayer-60ft.md');

/**
 * The Equipment desk with the opening pull-type sprayer selected. Its
 * condition, calibration, field-condition and sprayer-care sections are real
 * surfaces.
 */
async function sprayerDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.getByRole('button', {
    name: 'Select machine Pull-type sprayer (60 ft)',
  });
  await expect(row).toBeVisible();
  await row.click();
  await expect(
    office.getByRole('region', { name: 'Dossier for sprayer_pull_60ft' }),
  ).toBeVisible();
  return office;
}

/**
 * Open a tool from the office's full tool index by its player label. The index
 * lists every tool in the phase, so this works even when the dock chip is
 * locked; the action dialog then states its own reason.
 */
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
  test('A student can complete a legal, effective spray job without reading JSON or a tool name.', async ({
    page,
  }) => {
    await sprayerDesk(page);
    await plainLanguage(page);
    const action = await openTool(page, 'Spray a field');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the spray form is blind to the label gates and the weather window - wind, buffer, PHI/REI, bee hazard and applicator certification are assembled nowhere',
    );
    await expect(
      action.getByRole('region', { name: 'Spray Wizard' }),
    ).toBeVisible();
  });

  test('The label gates (PHI, REI, plant-back, buffer, pollinator) are shown as a checklist before commitment.', async ({
    page,
  }) => {
    const office = await sprayerDesk(page);
    // The sprayer-care card is real on the Equipment desk.
    await expect(office.getByText('Sprayer care')).toBeVisible();
    test.fail(
      true,
      'gap: PHI, REI, plant-back and buffer are split across the pest label panel, the sprayer pre-flight and the plant-back text - none is a checklist row beside the Spray button',
    );
    await expect(
      office.getByRole('region', { name: 'Label gates checklist' }),
    ).toBeVisible();
  });

  test('Weather refusal is explained with a next window.', async ({ page }) => {
    const office = await sprayerDesk(page);
    // Field conditions are real for a linked field.
    await expect(
      office.getByRole('region', { name: 'Field conditions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the drift verdict arrives as a refusal after submit - no spray surface names the reason and the next window, and the product wind cap lives two desks away',
    );
    await expect(
      office.getByRole('region', { name: 'Weather window strip' }),
    ).toBeVisible();
  });

  test('An overdue calibration visibly increases chemical use/cost and shows a calibrate action.', async ({
    page,
  }) => {
    const office = await sprayerDesk(page);
    await expect(
      office.getByRole('region', { name: 'Calibration' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the calibration consequence is a sentence on the Equipment board - the spray preview shows no over-application or overlap waste and no priced chemical increase; the 180-day clock applies UNCALIBRATED_SPRAY_OVERAPPLY_PCT (15%) and LAPSED_OVERLAP_WASTE_PCT (7.5% without RTK), and NEW-CAL-DEBT leaves the starting-fleet sprayer overdue from day 0',
    );
    await expect(
      office.getByRole('region', { name: 'Calibration due banner' }),
    ).toBeVisible();
  });

  test('The pest/disease effect and the residue timer are visible after the pass.', async ({
    page,
  }) => {
    await sprayerDesk(page);
    test.fail(
      true,
      'gap: no post-pass efficacy or residue timer is rendered - the receipt is the generic order result with changed sections only',
    );
    await expect(
      page.getByRole('region', { name: 'Residue timer' }),
    ).toBeVisible();
  });

  test('Chemical, water, hours and cash each change exactly once.', async ({
    page,
  }) => {
    await sprayerDesk(page);
    test.fail(
      true,
      'gap: no spray receipt shows chemical, water, hours and cash settling exactly once, and WATER-BUFFER-MISSING means the carrier water is a label input with no tank capacity, water debit or refill step',
    );
    await expect(
      page.getByRole('region', { name: 'Settled spray receipt' }),
    ).toBeVisible();
  });

  test('A failed or rejected job leaves the field and inventory unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (stage 11): a rejected booking creates no work order,
    // no residue and no cash.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const rejected = await submitTurn(request, sessionId, [
        {
          name: 'spray_field',
          args: {
            fieldId: 'F-999',
            product_id: 'not_a_real_product',
            rate_l_ac: 10,
          },
        },
      ]);
      expect(rejected.ok, 'a spray on an unknown field is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused spray posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    // And a batch with one bad call rolls back the good one.
    await batchRollsBack(page);
  });

  test('The spray log is inspectable per field and product.', async ({
    page,
  }) => {
    const office = await sprayerDesk(page);
    test.fail(
      true,
      'gap: no spray log groups passes by field and product - the history and work-order desks show generic orders',
    );
    await expect(office.getByRole('region', { name: 'Spray log' })).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the spray surface; fields, products, tractors and hives are chosen by name from pickers, and the checklist reads its gates in plain words.', async ({
    page,
  }) => {
    const office = await sprayerDesk(page);
    await expect(office.getByText('Sprayer care')).toBeVisible();
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as sprayer_pull_60ft, and no spray surface offers named field, product, tractor and hive pickers with a plain-word checklist',
    );
    await noEngineIds(page);
  });

  test('Rate and carrier volume are bounded, unit-labelled steppers with defaults, and the pressure-reduction figure is labelled an estimate, distinct from the settled readings.', async ({
    page,
  }) => {
    await sprayerDesk(page);
    const action = await openTool(page, 'Spray a field');
    // The rate is a bounded number with a visible unit chip.
    await expect(action.getByText('(L/ac)').first()).toBeVisible();
    const rate = action.getByRole('spinbutton').first();
    await expect(rate).toBeVisible();
    await expect(rate).toHaveAttribute('min', '0');
    await action.getByText(/More options/).click();
    await expect(action.getByText('(L/ac)')).toHaveCount(2);
    test.fail(
      true,
      'gap: the rate and carrier volume carry no label-midpoint defaults, and the pressure-reduction figure is never shown, let alone labelled an estimate',
    );
    await expect(action.getByText(/at this rate/i)).toBeVisible();
  });

  test('The deal (acres, product, water, hours, diesel, cost, cash after) is visible before Spray, and the receipt stays in the wizard with "Spray another" and "Done".', async ({
    page,
  }) => {
    await sprayerDesk(page);
    const action = await openTool(page, 'Spray a field');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray preview totals the deal, and the receipt is generic - no "Spray another" action exists',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(
      action.getByRole('button', { name: 'Spray another' }),
    ).toBeVisible();
  });

  test('At 360 px the checklist and pickers have no horizontal overflow, gate-fix buttons are 44 px targets, and axe is clean with the wizard open.', async ({
    page,
  }) => {
    const office = await sprayerDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Spray Wizard with its checklist does not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Spray Wizard' }),
    ).toBeVisible();
  });

  test('A test names the gate behaviour: a spray with a missing pollinator notice or a PHI conflict cannot reach the receipt, and a refused pass leaves chemical, acres and residue unchanged.', async ({
    page,
  }) => {
    const office = await sprayerDesk(page);
    test.fail(
      true,
      'gap: no gate refusal is rendered - a missing pollinator notice or a PHI conflict cannot be exercised, and no refused-pass receipt shows chemical, acres and residue unchanged',
    );
    await expect(
      office.getByRole('region', { name: 'Gate refusal' }),
    ).toBeVisible();
  });
});
