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
 * Field cultivator (15 ft) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Prepare seedbed" card before planting, a
 * Cultivation Planner with depth and timing, a weed-flush tip card and a
 * no-till refusal card.
 *
 * Analysis (Partially supported): the engine computes a real seedbed quality
 * from depth and passes and feeds it into planting establishment, but the
 * dashboard never shows it: the cultivator shares the generic `till` form with
 * the plow and subsoiler, so the player cannot see the seedbed score, the weed
 * trade-off or whether the field is ready to plant.
 *
 * Results (prompt_results/entity-readiness/equipment/field-cultivator-15ft):
 * partially functional; the cultivate loop is source-verified end to end and
 * economics are not established; findings include COMMON-01 (a second buy of a
 * starting-fleet id is not refused), COLD-EXPOSURE-CAP, USED-BASIS and the low
 * COLD-WEAR-VALUE, TRAFFIC-REFUSAL-VS-QUEUE and WEED-FLUSH-NUANCE (the "flush"
 * is a direct seedbank reduction, tillWeedMultiplier 0.6-0.97).
 */
const prompt = loadPrompt('plan-prompt/equipment-18-field-cultivator-15ft.md');

/** The Equipment desk with the opening field cultivator selected. */
async function cultivatorDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.getByRole('button', {
    name: 'Select machine Field cultivator (15 ft)',
  });
  await expect(row).toBeVisible();
  await row.click();
  await expect(
    office.getByRole('region', { name: 'Dossier for field_cultivator_15ft' }),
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
  test('A student can cultivate a field and see the seedbed and weed-flush change without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await cultivatorDesk(page);
    await plainLanguage(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    test.fail(
      true,
      'gap: the engine computes seedbedQuality from depth and passes but no projection exposes it - the pass shows no seedbed reading and no weed-flush note',
    );
    await expect(
      office.getByRole('region', { name: 'Cultivation preview' }),
    ).toBeVisible();
  });

  test('A no-till field is refused with a reason and alternative.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    test.fail(
      true,
      'gap: TILLAGE_SYSTEM_CONFLICT is returned on submit, and the policy explanation only appears in the outcome banner after the fact - the form pre-checks nothing',
    );
    await expect(
      page.getByRole('region', { name: 'No-till refusal card' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Plant directly|Change tillage policy/ }),
    ).toBeVisible();
  });

  test('Wet or frozen ground is refused.', async ({ page }) => {
    const office = await cultivatorDesk(page);
    await expect(
      office.getByRole('region', { name: 'Field conditions' }),
    ).toBeVisible();
    const action = await openTool(page, 'Prep a field (till)');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: the till form does not pre-check moisture or frost - trafficability is only on the field environment board and the refusal arrives after submit',
    );
    await expect(
      action.getByRole('region', { name: 'Ground conditions refusal' }),
    ).toBeVisible();
  });

  test('Depth and pass count visibly change the preview and the result.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(
      action.getByRole('spinbutton', { name: 'Depth cm' }),
    ).toBeVisible();
    await expect(
      action.getByRole('spinbutton', { name: 'Passes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: depth and passes drive the engine, but the preview shows no seedbed delta and no recommended band - the dialog is the generic dry run',
    );
    await expect(action.getByText(/seedbed (rough|fair|good|excellent)/i)).toBeVisible();
  });

  test('The next planting card reflects the prepared seedbed.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    const action = await openTool(page, 'Plant a crop');
    // The plant dialog does carry the generic seedbed hint.
    await expect(action.getByText(/needs a seedbed/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the hint is generic text - no chip reads the published seedbed state as "Seedbed good - ready" or "Seedbed rough - cultivate first"',
    );
    await expect(action.getByText(/Seedbed good/)).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once per pass.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    // Engine authority (stage 1): the catalog unit is 1,200,000 c with a
    // zero-day lead, and one order posts its cash once.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'field_cultivator_15ft' } },
      ]);
      expect(
        bought.ok,
        `the 15 ft cultivator should be orderable: ${bought.code}`,
      ).toBe(true);
      const details = bought.results[0]?.details ?? {};
      expect(details['equipmentId']).toBe('field_cultivator_15ft');
      expect(details['purchasePriceCents']).toBe(1_200_000);
      expect(details['leadTimeDays']).toBe(0);
      expect(details['delivered'], 'zero-day lead delivers immediately').toBe(
        true,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'one order debits the catalog price once',
      ).toBe(1_200_000);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no cultivation receipt shows fuel, hours, condition and cash settling exactly once; COLD-EXPOSURE-CAP also leaves the winter exposure bounded per night (8%) but not per year',
    );
    await expect(
      page.getByRole('region', { name: 'Settled cultivation receipt' }),
    ).toBeVisible();
  });

  test('The cultivation log persists and is inspectable.', async ({ page }) => {
    const office = await cultivatorDesk(page);
    test.fail(
      true,
      'gap: no cultivation log exists - work orders are listed generically with no per-field history',
    );
    await expect(
      office.getByRole('region', { name: 'Cultivation log' }),
    ).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-till.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the cultivation surface; the seedbed meter reads words ("good"), not a bare score.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as field_cultivator_15ft, and there is no seedbed meter at all - words or score',
    );
    await noEngineIds(page);
    await expect(page.getByText(/Seedbed: good/)).toBeVisible();
  });

  test('The seedbed delta and the flush interval are labelled estimates, and the interval shows days with a range rather than one fake-precise number.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    test.fail(
      true,
      'gap: no seedbed delta and no flush interval are shown - the engine models no germination interval (WEED-FLUSH-NUANCE: the pass directly cuts the seedbank, tillWeedMultiplier 0.6-0.97), so the UI has no estimate to label',
    );
    await expect(page.getByText(/about \d+-\d+ days/i)).toBeVisible();
  });

  test('An unsurveyed field shows "not surveyed", never an implied zero weed pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The stone row keeps an unsurveyed field with an honest "no survey"
    // badge; the weed rows do the opposite and drop it.
    await expect(office.getByText('Stone survey')).toBeVisible();
    await expect(office.getByText(/No stone survey reported/)).toBeVisible();
    test.fail(
      true,
      'gap: weed rows filter out any field with no stage or pressure (field-pass-planner), so a field with no weed survey silently disappears instead of reading "not surveyed"',
    );
    await expect(office.getByText(/not surveyed/i)).toBeVisible();
  });

  test('The deal is visible before Cultivate, and the receipt keeps the settled result with a "Schedule planting" next step.', async ({
    page,
  }) => {
    await cultivatorDesk(page);
    test.fail(
      true,
      'gap: no cultivation deal is previewed and no receipt offers a Schedule planting next step',
    );
    await expect(
      page.getByRole('region', { name: 'Cultivation receipt' }),
    ).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the order warning when cultivation is planned immediately before planting.', async ({
    page,
  }) => {
    const office = await cultivatorDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Cultivation Planner does not exist; only the Equipment desk can be measured at 360 px, and no order warning exists',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Order warning' }),
    ).toBeVisible();
  });
});
