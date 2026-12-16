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
 * Mechanical weeder - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Weed window" card, a Weeding Planner, a
 * refusal card and a seedbank trend card.
 *
 * Analysis (Partially supported): the weed planner row and the pest desk
 * already carry the stage band, pressure, refusals, next step, injury warning,
 * seedbank projection and resistance, and the engine has a real tool ladder and
 * timing model, but unsurveyed fields are hidden rather than shown, the injury
 * warning ignores the operator's skill, the weeder's partial efficacy at medium
 * stage is never stated, and a pass is not logged against the seedbank trend.
 *
 * Results (prompt_results/entity-readiness/equipment/mechanical-weeder):
 * partially functional; the weed loop is source-verified end to end and
 * economics are not established; findings 3 medium (WEED-01 cultivation does
 * not move herbicide-resistance state, COLD-EXPOSURE-CAP, USED-BASIS) and 2 low
 * (COLD-WEAR-VALUE, LAYUP-DEAD-BRANCH).
 */
const prompt = loadPrompt('plan-prompt/equipment-25-mechanical-weeder.md');

/** The Crops desk, where the weed window planner row lives. */
async function crops(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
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
  test('A student can run a weeding pass and see the weed reduction without reading JSON or a tool name.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Mechanical weed pass');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the pass surface shows no weed stage, pressure or reduction forecast - the planner row is missing entirely for an unsurveyed field',
    );
    await expect(
      action.getByRole('region', { name: 'Weeding Planner' }),
    ).toBeVisible();
  });

  test('The weed-stage window is visible before confirming.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: the window band is only an internal enum (field-ops-plan maps stage words to before-window / window / late) - no strip or band is drawn',
    );
    await expect(page.getByText(/crop-safe/)).toBeVisible();
  });

  test('A non-row crop, a clean field and oversized weeds each get a plain refusal and a next step.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: a field with no weed reading gets no row at all, so none of the three refusal sentences or their next steps can be read; the engine codes are WEED_PRESSURE_BELOW_THRESHOLD (scout_field), WEED_TOO_LARGE_FOR_MECHANICAL (spray_field) and HOE_NON_ROW_CROP for the row hoe',
    );
    await expect(office.getByText(/broadcast crop/)).toBeVisible();
    await expect(office.getByText(/next step/i)).toBeVisible();
  });

  test('Crop-injury risk is warned when the stage is marginal.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: the injury warning ignores the chosen operator skill - observe-views computes it from stage and spacing only, while weedPassTimingOutcome applies late canopy 0.75 and low skill 0.85 and books injury up to 0.15 as sprayDamage; the weeder is also only 55% effective on medium weeds versus 100% for small',
    );
    await expect(office.getByText(/injury risk/i)).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once.', async ({
    page,
  }) => {
    await crops(page);
    // Engine authority (stage 2): the weeder is 900,000 c with a zero-day lead,
    // and a second purchase is refused without a cash move.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const first = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'mechanical_weeder' } },
      ]);
      expect(first.ok, `the weeder should be orderable: ${first.code}`).toBe(
        true,
      );
      expect(first.results[0]?.details?.['purchasePriceCents']).toBe(900_000);
      expect(first.results[0]?.details?.['delivered']).toBe(true);
      const afterFirst = await sessionDetail(request, sessionId);
      const cashAfterFirst = afterFirst.context?.finance?.cashCents ?? 0;
      expect(cashBefore - cashAfterFirst).toBe(900_000);
      const second = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'mechanical_weeder' } },
      ]);
      expect(second.ok, 'a second weeder is refused').toBe(false);
      expect(second.code).toBe('DUPLICATE_EQUIPMENT');
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
          0,
        'the refused retry posts no cash',
      ).toBe(cashAfterFirst);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no weeding receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled weeding receipt' }),
    ).toBeVisible();
  });

  test('The weeding log and seedbank trend persist and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The weed screen is real, with its one-season advisory.
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    await expect(
      office.getByText(/Stage band, seedbank projection, carryover and resistance/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no weeding log and no multi-season trend line with the current point marked - the pest desk shows a one-season table only',
    );
    await expect(
      office.getByRole('region', { name: 'Weeding log' }),
    ).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-weed.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the weeding surface; the weed stage is words plus a scale, and refusals are sentences with a next action.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: no weed row exists to read a stage as words plus a scale, and the planner prints the field as a raw mono id',
    );
    await noEngineIds(page);
    await expect(page.getByText(/seedling/)).toBeVisible();
  });

  test('An unsurveyed field shows "not surveyed", never an implied clean field.', async ({
    page,
  }) => {
    const office = await crops(page);
    // The stone row keeps an unsurveyed field honestly; the weed rows drop it.
    await expect(office.getByText('Stone survey')).toBeVisible();
    await expect(office.getByText(/No stone survey reported/)).toBeVisible();
    test.fail(
      true,
      'gap: weed rows filter out any field with no stage or pressure (field-pass-planner), so a field with no weed survey silently disappears instead of reading "not surveyed"',
    );
    await expect(office.getByText(/not surveyed/i)).toBeVisible();
  });

  test('The seedbank trend is labelled historical and has a text summary for screen readers.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: the projection is a table cell, not a trend - no multi-season line is labelled historical with this season marked, and no text summary is announced',
    );
    await expect(
      office.getByRole('region', { name: 'Seedbank trend' }),
    ).toBeVisible();
  });

  test('The deal (acres, hours, litres, dollars, weeds removed, crop safety) is visible before Weed, and the receipt keeps the settled result and seedbank point.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: no weed-pass preview shows acres, hours, litres, dollars, weeds removed or crop safety, and no receipt keeps a seedbank point',
    );
    await expect(page.getByRole('region', { name: 'Weed deal' })).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the clean-field skip (nothing is spent when the pass is skipped).', async ({
    page,
  }) => {
    await crops(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the clean-field state does not exist (a clean field with no seedbank has no row at all), so the skip cannot be named or shown to spend nothing',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByText(/below the threshold|save the pass/),
    ).toBeVisible();
  });
});
