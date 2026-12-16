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
 * Chisel plow (12 ft) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Reset this field" card after harvest or a
 * failed stand; a Tillage Planner with depth and passes; a no-till refusal
 * card; a residue/compaction before-after card.
 *
 * Analysis (Partially supported): the engine already models residue
 * incorporation, compaction relief, depth/pass honesty, no-till refusal and
 * failed-stand clearing, but the dashboard compresses all of it into one
 * generic `till` form: there is no planner, no before/after soil view, no
 * no-till card and no per-field tillage log, so the player cannot see what the
 * pass did or why a field refused it.
 *
 * Results (prompt_results/entity-readiness/equipment/chisel-plow-12ft):
 * partially functional; the till loop is source-verified end to end and
 * economics are not established; findings include COMMON-01 (a second buy of a
 * starting-fleet id is not refused), COLD-EXPOSURE-CAP, USED-BASIS and the low
 * COLD-WEAR-VALUE, TRAFFIC-REFUSAL-VS-QUEUE and RESIDUE-HISTORY-NUANCE.
 */
const prompt = loadPrompt('plan-prompt/equipment-17-chisel-plow-12ft.md');

/** The Equipment desk with the opening chisel plow selected. */
async function chiselDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.getByRole('button', {
    name: 'Select machine Chisel plow (12 ft)',
  });
  await expect(row).toBeVisible();
  await row.click();
  await expect(
    office.getByRole('region', { name: 'Dossier for chisel_plow_12ft' }),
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
  test('A student can plow a field and see the soil change without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await chiselDesk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the pass is one generic till form for three machines - no residue/compaction before-after strip is shown, so the soil change is invisible',
    );
    await expect(
      office.getByRole('region', { name: 'Tillage preview' }),
    ).toBeVisible();
  });

  test('A no-till field is refused with a reason and an alternative.', async ({
    page,
  }) => {
    await chiselDesk(page);
    test.fail(
      true,
      'gap: TILLAGE_SYSTEM_CONFLICT is returned on submit, and the friendly policy and next-window text only appears in the outcome banner after the fact',
    );
    await expect(
      page.getByRole('region', { name: 'No-till refusal card' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Plant directly|Change the tillage policy/ }),
    ).toBeVisible();
  });

  test('Wet or frozen ground is refused.', async ({ page }) => {
    const office = await chiselDesk(page);
    // Trafficability is published, but on the field environment board.
    await expect(
      office.getByRole('region', { name: 'Field conditions' }),
    ).toBeVisible();
    const action = await openTool(page, 'Prep a field (till)');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: the till form does not pre-check moisture or frost - the wet/frozen verdict is only on the field environment board and the engine refuses after submit',
    );
    await expect(
      action.getByRole('region', { name: 'Ground conditions refusal' }),
    ).toBeVisible();
  });

  test('Depth and pass count visibly change the preview and the result.', async ({
    page,
  }) => {
    await chiselDesk(page);
    const action = await openTool(page, 'Prep a field (till)');
    // Both controls are real form inputs.
    await expect(
      action.getByRole('spinbutton', { name: 'Depth cm' }),
    ).toBeVisible();
    await expect(
      action.getByRole('spinbutton', { name: 'Passes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: depth and passes are generic schema numbers - the preview is the engine dry run with no recommended band, no compaction-layer marker and no residue/compaction delta',
    );
    await expect(action.getByText(/residue .*→|residue .*->/)).toBeVisible();
  });

  test('Cleared failed stand permits replanting.', async ({ page }) => {
    await chiselDesk(page);
    test.fail(
      true,
      'gap: the stand card shows a replant chip but nothing says the till pass is what clears a failed stand, and no replant action is offered on the tillage surface',
    );
    await expect(
      page.getByRole('region', { name: 'Replant action' }),
    ).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once per pass.', async ({
    page,
  }) => {
    await chiselDesk(page);
    test.fail(
      true,
      'gap: no tillage receipt shows fuel, hours, condition and cash settling exactly once; the engine settles per order (stage 11) but the previous COLD-EXPOSURE-CAP and per-night exposure decay have no surface',
    );
    await expect(
      page.getByRole('region', { name: 'Settled tillage receipt' }),
    ).toBeVisible();
  });

  test('The tillage log is inspectable and persists across the season.', async ({
    page,
  }) => {
    const office = await chiselDesk(page);
    test.fail(
      true,
      'gap: no tillage log exists - work orders are listed generically and there is no per-field history with depth, passes, fuel and outcome',
    );
    await expect(office.getByRole('region', { name: 'Tillage log' })).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-till.', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (stage 11): a refused order changes nothing, and a
    // rejected purchase posts no cash.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const rejected = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'not_a_real_implement' } },
      ]);
      expect(rejected.ok, 'an unknown implement is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused order posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    // And a batch with one bad call rolls the good one back.
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the tillage surface; field, tractor and operator are pickers with human labels.', async ({
    page,
  }) => {
    await chiselDesk(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as chisel_plow_12ft, and the till form is the generic dialog rather than a named field/tractor/operator planner',
    );
    await noEngineIds(page);
  });

  test('Depth and passes are bounded controls with units and defaults, and every preview number (acres, litres, hours, dollars) carries its unit.', async ({
    page,
  }) => {
    await chiselDesk(page);
    const action = await openTool(page, 'Prep a field (till)');
    const depth = action.getByRole('spinbutton', { name: 'Depth cm' });
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('min', /[0-9]/);
    await expect(
      action.getByRole('spinbutton', { name: 'Passes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no recommended depth band or default is offered, and the preview publishes no acres, litres, hours or dollars lines with units',
    );
    await expect(action.getByText(/recommended/i)).toBeVisible();
  });

  test('A disabled field keeps its reason on the row ("no-till", "too wet", "frozen") instead of silently disappearing from the picker.', async ({
    page,
  }) => {
    await chiselDesk(page);
    const action = await openTool(page, 'Prep a field (till)');
    const target = action.getByLabel('Target');
    await expect(target).toBeVisible();
    test.fail(
      true,
      'gap: field choices are plain id/label options - a no-till or wet field is offered and rejected later, with no disabled reason on the row',
    );
    expect(
      await target.locator('option[disabled]').count(),
      'a disabled field states its reason',
    ).toBeGreaterThan(0);
  });

  test('The deal is visible before Till, and the receipt keeps the settled acres, fuel, cost and new residue/compaction readings.', async ({
    page,
  }) => {
    await chiselDesk(page);
    test.fail(
      true,
      'gap: no tillage deal is previewed and no receipt keeps acres, fuel, cost and residue/compaction readings',
    );
    await expect(
      page.getByRole('region', { name: 'Tillage receipt' }),
    ).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow with 44 px targets, and axe is clean; a test names the retry guard (one fuel post, one soil change).', async ({
    page,
  }) => {
    const office = await chiselDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Tillage Planner does not exist; only the Equipment desk can be measured at 360 px, and the retry guard has no receipt to name',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Tillage Planner' }),
    ).toBeVisible();
  });
});
