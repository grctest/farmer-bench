import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Field rotation history - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "History" strip on every field card; a
 * next-crop rotation chip in the plan queue; a harvest reconciliation card; a
 * suggestion when a rotation is at risk.
 *
 * Analysis (Partially supported): the crop desk already shows a bounded field
 * history, a rotation verdict with reasons and advice, a diversity percentage
 * and a continuous-crop hint, and the guided crop wizard puts the rotation
 * effect into its planting preview; but the history is a text join rather than
 * a four-season strip, the planting dialog itself never shows the effect, there
 * is no nitrogen removal or fixation reconciliation, no per-zone history, no
 * gap or repair language, and no two-cycle comparator.
 *
 * Results (prompt_results/entity-readiness/land/field-rotation-history):
 * partially ready; stages 1-12 audited, 10 functional, 1 partially functional
 * (6) and 1 not verifiable (12); findings 1 medium, 3 low - the consecutive
 * penalty is applied twice (refined 0.94 x zoned 0.96 for a second corn
 * season, FH-01), planting-quality helpers are test-only (FH-03) and the
 * strict refusal branch is unreachable (FH-04).
 */
const prompt = loadPrompt('plan-prompt/land-08-field-rotation-history.md');

/** Open the Crop desk, where field history and rotation live. */
async function cropDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A player can see the last four crops on a field without opening a report.', async ({
    page,
  }) => {
    const office = await cropDesk(page);
    // The rotation model is published in the desk, not a separate report.
    await expect(
      office.getByRole('heading', { name: /Rotation & calendar/ }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    // Engine authority (stages 1-2): the field record keeps at most four
    // seasons, year-keyed and deduped.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: {} },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      const details = (status.results[0]?.details ?? {}) as Record<string, unknown>;
      const fields = (details['fields'] ?? []) as readonly Record<string, unknown>[];
      const history = JSON.stringify(fields[0]?.['fieldHistory'] ?? null);
      expect(history, 'the history is published').not.toBe('null');
      const years = [...history.matchAll(/"yearIndex":\s*(\d+)/g)].map(
        (match) => Number(match[1]),
      );
      expect(
        years.length,
        'the memory is bounded to the last four seasons',
      ).toBeLessThanOrEqual(4);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      "gap: the history is a sentence, not a memory - seasons.join(' → ') (crop-desk.tsx:1883) loses the year labels and yields the projection already carries (FieldHistoryView.seasons[].yearIndex, yieldPerAcre)",
    );
    await expect(office.getByText(/last four seasons|four-season/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The continuous-corn penalty and its legume release are explained in plain language before planting.', async ({
    page,
  }) => {
    const plant = await openAction(page, 'Plant a crop');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the penalty is absent where the seed is booked - only the wizard preview shows the rotation line (season-plan.ts:161-186); the plant_field dialog never composes it, and FH-01 means the realized consecutive penalty is the product of two authorities (0.94 x 0.96), not the published 0.96',
    );
    await expect(plant.getByText(/corn after corn|rotation reset/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The legume nitrogen credit appears in the harvest summary and the ledger.', async ({
    page,
  }) => {
    const harvest = await openAction(page, 'Harvest a field');
    await expect(harvest.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the N ledger is explicitly unpublished - the rotation card footnote says the per-year penalty in bushels and dollars and the legume N credit ledger are not published (crop-desk.tsx:2024-2028)',
    );
    await expect(harvest.getByText(/lb N\/ac|nitrogen credit/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing history year produces a gentle warning, not a crash or a silent skip.', async ({
    page,
  }) => {
    await cropDesk(page);
    test.fail(
      true,
      'gap: a missing year is simply absent from seasons (protocol.ts:3043-3057) - there is no gap row, no conservative-estimate explanation and no repair path',
    );
    await expect(page.getByText(/history gap/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The same rotation can be run twice and the second cycle shows a consistent story.', async ({
    page,
  }) => {
    await cropDesk(page);
    test.fail(
      true,
      'gap: there is no two-cycle comparator that runs the same rotation twice and aligns the cycles by year, and FH-01 makes the second cycle pay a doubled consecutive penalty (0.94 x 0.96 ≈ 0.902) rather than the documented factor',
    );
    await expect(page.getByText(/second cycle|two-cycle/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Per-zone history is visible without losing the field-level view.', async ({
    page,
  }) => {
    await cropDesk(page);
    // Engine authority (stage 7): zone histories are mirrored at harvest and
    // reach the field status projection.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: { include_zones: true } },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      expect(
        JSON.stringify(status.results[0]?.details),
        'zone histories are persisted beside the field memory',
      ).toMatch(/zoneHistories|zoneHistory/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: FieldHistoryView is per field (protocol.ts:3043-3057) and the zone board shows current stage and GDD only - zone divergence is invisible',
    );
    await expect(page.getByText(/zone history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Keyboard-only navigation reaches the history and the planner.', async ({
    page,
  }) => {
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: /Rotation & calendar/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no History strip and no rotation-aware planner to reach by keyboard - the timeline is a static card',
    );
    await expect(office.getByRole('region', { name: /history/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The planting confirm and harvest reconciliation share one shell, and no crop code, tool name or JSON appears on the timeline.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await openAction(page, 'Plant a crop');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(plant.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const harvest = await openAction(page, 'Harvest a field');
    await expect(harvest.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(harvest.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: there is no harvest reconciliation surface at all - harvest attribution itemizes loss factors only (harvest-attribution.ts:160-311), with no nitrogen line and no timeline',
    );
    await expect(
      page.getByRole('region', { name: /harvest reconciliation/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The yield factor and nitrogen figures are unit-labelled and labelled `est.` before planting, and a gap is never shown as zero.', async ({
    page,
  }) => {
    const plant = await openAction(page, 'Plant a crop');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the planting confirm shows no rotation yield factor, no nitrogen figure in lb N/ac and no estimate label; a gap year is not represented at all',
    );
    await expect(plant.getByText(/lb N\/ac/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Harvest ends in a reconciliation receipt, and the diversity meter has a text value and a table.', async ({
    page,
  }) => {
    await cropDesk(page);
    test.fail(
      true,
      'gap: the harvest receipt does not itemize removal, fixation and the soil-pool change, and diversity is a bare % with no band words, gauge or table (crop-desk.tsx:1885-1887)',
    );
    await expect(
      page.getByRole('table', { name: /diversity/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('360 px has no horizontal overflow with the strip as a vertical list, axe is clean for serious/critical, and a test names "the rotation penalty is visible before the seed is booked".', async ({
    page,
  }) => {
    await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no History strip to reflow, and the named rotation-penalty scenario has no surface or test',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /history strip/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
