import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Coverage-run-cap-fallback farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Coverage detail drawer on a work-order
 * card - map state, reason chip, percentage and a "What this means" line -
 * plus the field map's legend note.
 *
 * Analysis (Partially supported): the engine publishes a bounded coverage note
 * (full, simplified, unavailable plus cap reason and value) and the Work
 * Orders desk renders it with a reason chip, the exact percentage, an
 * unavailable placeholder and an invariant banner, but there is no detail
 * drawer, map-layer toggle, report action or manual inspector table.
 */
const prompt = loadPrompt('extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md');

/**
 * Open the coverage receipt inside the Work Orders desk. On the opening farm
 * no zoned pass runs yet, and the receipt says that honestly instead of
 * drawing a blank.
 */
async function coverage(page: Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(
    page.getByText(
      /No zoned pass is running\. The engine publishes zone progress only for zoned work orders/,
    ),
  ).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Crossing the run cap produces a note that names the run cap and keeps the exact percentage.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: no opening work order crosses the run cap, so the simplified note with its "The percentage stays exact" line is never rendered; the cap values only print inside a running pass',
    );
    await expect(
      page.getByText(/Map simplified - over [\d,]+ coverage runs/),
    ).toBeVisible();
  });

  test('Crossing the cell cap produces an honest unavailable state, never a silent blank.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: no opening work order crosses the cell cap, so the bordered unavailable placeholder is never rendered; an order without a map can only say "no mask runs are published"',
    );
    await expect(
      page.getByText(/The detailed map can't be drawn for this order/),
    ).toBeVisible();
  });

  test('The fallback note is resolution-independent - changing cell size alone does not trigger it.', async ({
    page,
  }) => {
    await coverage(page);
    // Nothing on the surface blames resolution for a fallback.
    await expect(page.getByText(/low resolution/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the caps line that states "Cell size (resolution) is not a fallback cause" only renders inside a running pass, and the receipt\'s empty state carries no cap note at all',
    );
    await expect(
      page.getByText(
        /Cell size \(resolution\) is not a fallback cause - only the run or cell cap is\./,
      ),
    ).toBeVisible();
  });

  test('Coverage invariants hold after each commit, and a failure is visible and reportable.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: the invariant banner exists in the receipt but has no report action (the copy says "report this" without a verb), and no seeded order fails its invariant to show it',
    );
    await expect(page.getByRole('button', { name: /Report this/ })).toBeVisible();
  });

  test('No raw tool name, cap constant name or JSON appears on a player surface; caps read in plain words ("over 512 coverage runs") with the raw counts only in the inspector.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: the coverage receipt prints raw order ids and field ids in monospace and mixes the caps into one run-on line ("512 runs · 100,000 cells · N columns") instead of plain-word cap notes with counts in an inspector',
    );
    await expect(page.getByText(/over [\d,]+ coverage runs/).first()).toBeVisible();
    await noEngineIds(page);
  });

  test('The percentage is unit-labelled ("62% worked") and identical whether the map, the band or the unavailable placeholder is shown.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: the exact percentage line is only rendered for an order that publishes progress; with no such order the "% worked · exact" text never appears beside a map state',
    );
    await expect(page.getByText(/% worked · exact/)).toBeVisible();
  });

  test('The reason chip distinguishes run cap, cell cap and full detail, and never blames resolution.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: the reason chip only renders per order; no order in the opening farm publishes a run-cap, cell-cap or full-detail chip to read',
    );
    await expect(
      page.getByText(/^(run cap|cell cap|full detail)/).first(),
    ).toBeVisible();
  });

  test('A test names the fallback honesty: crossing the cell cap renders the unavailable placeholder, not an empty box, and the percentage remains visible.', async ({
    page,
  }) => {
    await coverage(page);
    test.fail(
      true,
      'gap: no order crosses the cell cap in the opening farm, and the placeholder component is only reached from an engine-published cell-cap state',
    );
    await expect(
      page.getByText(/It covers more than [\d,]+ cells, over the cell cap/),
    ).toBeVisible();
    await expect(page.getByText(/% worked/).first()).toBeVisible();
  });
});
