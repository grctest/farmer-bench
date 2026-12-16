import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Tile-drainage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Drainage desk with a field drainage card;
 * a Water-ops panel; a Repair queue; an Infrastructure list; suggestion cards
 * ("Storm damage: outlet blocked on Field 4"); journal and inbox.
 *
 * Analysis (Partially supported): the Water desk publishes per-field drainage
 * facts (pore space, ponding, tile, effective mm/day, retention, outlet,
 * trafficability), lists drainage records and assets, and its quick actions
 * reach install, repair and outlet control, but the install design inputs are
 * ignored by the engine, there is no waterlogging word, repair queue,
 * inspection clock, blowout probability or season payoff.
 *
 * Results (prompt_results/agent-readiness-v6/tile-drainage-farmer): partially
 * functional; findings 1 medium, 8 low - tile repairs are capitalized to
 * `structures` so storm damage never hits profit (D-01), caller design fields
 * are accepted but silently discarded (D-02), and the drainage readouts carry
 * several projection defects (blocked outlet cleared by a blowout, a
 * non-existent enabling tool, layered retention).
 */
const prompt = loadPrompt('scenario-prompts/63-tile-drainage-farmer.md');

/** The farm office with the Water & Energy desk open. */
async function waterDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Outlet mode and blowout state are always visible on the field card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The per-field table really does carry the tile and outlet columns for
    // the farm's field...
    await expect(
      office.getByRole('rowheader', { name: 'F-001' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Tile' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Outlet' }).first(),
    ).toBeVisible();
  });

  test('Tile design inputs are validated against bounds with the range shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(
      office.getByRole('columnheader', { name: 'Tile' }).first(),
    ).toBeVisible();
    // There is no install form, and the engine ignores the design inputs the
    // schema accepts. The report: "install_tile ignores spacing/depth/
    // coefficient (field-work.ts:1423-1431)."
    test.fail(
      true,
      'gap: no tile install form shows the design bounds - spacing, depth and coefficient have no ranges to validate against, and the engine ignores them when they are sent; D-02 (Low): install_tile echoes spacingM, depthM, drainageCoefficientMmPerDay and the other design keys in ignoredArgs and always installs DEFAULT_TILE_SYSTEM, while TILE_DESIGN_BOUNDS/validateTileSystem have no public-surface caller',
    );
    await expect(
      office.getByRole('region', { name: 'Install dialog' }),
    ).toBeVisible();
  });

  test('Install and repair show cost before posting and reconcile to the ledger after.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The field row publishes the drainage facts, but no cost preview exists:
    // the repair cost is not in the action summary. The report: "the dialog
    // summary has no drainage lines (action-summary.ts:449-489)."
    test.fail(
      true,
      'gap: no install or repair control shows its cost before posting, and nothing reconciles the posted cost to the ledger afterwards; D-01 (Medium): a repair debits structures and credits cash, so a storm repair leaves NAV unchanged and never reduces profit (installation is correctly capitalized; maintenance is 250c/ac + 1,200c/ac x waterway fraction)',
    );
    await expect(
      office.getByRole('region', { name: 'Repair queue' }),
    ).toBeVisible();
  });

  test('A storm-queued repair is distinguishable from a completed repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The blowout badge on the field row is the only blowout surface...
    await expect(
      office.getByRole('columnheader', { name: 'Outlet' }).first(),
    ).toBeVisible();
    // ...and there is no repair queue distinguishing queued from repaired.
    // The report: "no queue surface; repairs are one alert plus a quick
    // action."
    test.fail(
      true,
      'gap: no repair queue renders queued versus repaired states - a failed asset only shows a badge, so a storm-queued repair looks like a completed one; D-08 (Low): the auto-queued blowout repair is a construct order created with no machine or operator, so it can stay queued at 15% drainage, and D-04 (Low): a blowout silently clears a deliberate outlet block',
    );
    await expect(
      office.getByText(/repair queued|queued for repair/i),
    ).toBeVisible();
  });

  test('The payoff view separates capital, maintenance and workable days.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No payoff view exists. The report: "no drainage section in
    // season-recap.tsx."
    test.fail(
      true,
      'gap: there is no drainage payoff view separating install capital, repair cash and workable days; because a repair is capitalized (D-01), the season view would reconcile no storm cost against profit even if it existed',
    );
    await expect(office.getByRole('region', { name: 'Payoff' })).toBeVisible();
  });

  test('Spacing, depth and coefficient are bounded steppers with their ranges and units shown, and the field is a picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The drainage facts show effective mm/day with its unit...
    await expect(
      office.getByRole('columnheader', { name: 'Effective' }).first(),
    ).toBeVisible();
    // ...but there is no install form with bounded steppers for spacing,
    // depth and coefficient, or a field picker.
    test.fail(
      true,
      'gap: there is no install form with bounded spacing/depth/coefficient steppers showing their ranges and units, and no field picker; D-02 (Low): the engine has TILE_DESIGN_BOUNDS and validateTileSystem but the public install surface never validates a caller design',
    );
    await expect(
      office.getByRole('spinbutton', { name: /spacing/i }),
    ).toBeVisible();
  });

  test('Expected drainage gain is labelled an estimate until the next weather tick settles it.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No expected gain is shown at all. The report: "The gain estimate is not
    // shown at all."
    test.fail(
      true,
      'gap: no expected drainage gain is shown, so it is never labelled an estimate or marked settled by the next weather tick; D-06 (Low): the controlled-drainage retention is applied in three layers so the water actually held back can exceed the published 35-60% band',
    );
    await expect(office.getByText(/expected drainage gain/i)).toBeVisible();
  });

  test('The install/repair receipt - ft, coefficient, cost, reopen date - stays in the dialog until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The generic action receipt keeps money lines only. The report: "no
    // reopen date or queued label."
    test.fail(
      true,
      'gap: no install or repair happens, so no receipt keeps ft, coefficient, cost and reopen date - the generic receipt has no drainage block; D-03 (Low): install derives cash by subtraction instead of reading the ledger balance',
    );
    await expect(
      office.getByRole('region', { name: 'Install receipt' }),
    ).toBeVisible();
  });

  test('A missing soil-water value shows "not published", never a dry reading.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The table publishes "Not published" for a value it does not have...
    await expect(office.getByText('Not published').first()).toBeVisible();
    const table = office
      .getByRole('table')
      .filter({ hasText: 'Retention' })
      .first();
    const row = table.getByRole('row', { name: /F-001/ }).first();
    await expect(row).toBeVisible();
    // ...and never invents a dry reading.
    await expect(row).not.toContainText(/\bdry\b/i);
  });

  test('At 360 px the install dialog has no horizontal overflow, and axe reports no serious or critical violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The Water desk fits and scans clean, but there is no install dialog.
    test.fail(
      true,
      'gap: there is no install dialog - only the water desk inside the office dialog can be measured and scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Water-ops' }),
    ).toBeVisible();
  });
});
