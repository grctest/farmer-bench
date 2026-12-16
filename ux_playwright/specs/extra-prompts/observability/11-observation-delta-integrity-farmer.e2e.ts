import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  closeAction,
  openTray,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  previewThenConfirm,
} from '../../../support/probes.ts';

/**
 * Observation-delta-integrity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the "Since you last looked" card on the farm
 * desk, the Journal change summary, the finance delta chip, the work-order
 * delta chip, and the notice delta chip. The day-boundary moment where the
 * summary is replaced by the full morning view.
 *
 * Analysis (Partially supported): a "Since last turn" card and the day recap
 * already summarize cash, notices, alerts and deadlines, and the engine has a
 * real delta observation with id-level changes, but the card expands to
 * nothing, reconciles against nothing, never shows before/after debt or net
 * worth, and the engine's delta mode is not reachable from the dashboard.
 *
 * Results (prompt_results/agent-extra-readiness/observability/observation-delta-integrity):
 * PARTIAL - live and structurally sound, but not selectable from the published
 * schema and not always reconcilable; findings 0 high, 3 medium, 2 low, 1 info
 * - `observationDelta` is really called for `mode:'delta'` (OD-06), but `mode`
 * is absent from the published `get_observation` schema (OD-01), the notice
 * count delta cannot reconcile with the capped `changes.notices` (OD-02) and
 * the delta is computed after fidelity projection so view noise appears as
 * changes (OD-03); NAV availability is ambiguous (OD-04).
 */
const prompt = loadPrompt('extra-prompts/observability/11-observation-delta-integrity-farmer.md');

/** The change card the island renders after any farm delta. */
function changeCard(page: Page) {
  return page
    .locator('[data-slot="card"]')
    .filter({ hasText: 'Since last turn' });
}

/** Advance a whole day so the change card and the day recap both appear. */
async function advanceOneDay(page: Page) {
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await sleep.getByRole('button', { name: 'Next morning' }).click();
  const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
  await expect(recap).toBeVisible();
  return recap;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Notice and work-order count deltas match the added and removed ids in the change list.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    await expect(card).toContainText('The clock moved to a new phase.');
    // The journal's notices tab is the one surface that reconciles a count
    // with its visible slice and the engine cap.
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^notices/ }).click();
    await expect(page.getByText(/showing \d+ of \d+, sorted by id/)).toBeVisible();
    test.fail(
      true,
      'gap: the change card tracks cash, alerts and deadlines only - notices and work orders are not part of FarmDelta - and it never lists the ids behind a count (results OD-02: noticeCountDelta comes from the full list while changes.notices compares the capped 100-item slice)',
    );
    expect(
      await card.locator('li').count(),
      'each delta expands to the rows behind it',
    ).toBeGreaterThan(0);
  });

  test('The finance delta equals the before and after finance fields exactly, including cash, debt and net worth.', async ({
    page,
  }) => {
    await startFarm(page);
    // The HUD already publishes all three finance fields the delta must cover.
    await expect(page.getByText(/\$[\d,]+ cash/).first()).toBeVisible();
    await expect(page.getByText(/debt \$[\d,]+/).first()).toBeVisible();
    await expect(page.getByText(/net worth \$[\d,]+/).first()).toBeVisible();
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    test.fail(
      true,
      'gap: FarmDelta carries only cashCents - debt and net worth are never part of the change card, so the finance delta cannot equal the before/after finance fields (results OD-04: an absent NAV key is indistinguishable from an unchanged NAV, and a cash delta is not cross-checked against postings)',
    );
    await expect(card).toContainText(/Debt/);
    await expect(card).toContainText(/net worth/i);
  });

  test('An undefined value on one side shows "unknown", never a fabricated zero movement.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    test.fail(
      true,
      'gap: an absent count is coerced to 0 by snapshotFromContext (farm-desk counts default to []), so there is no unknown state and no "unknown - not zero" copy (results OD-04: NAV availability is ambiguous, so "unavailable" reads as "unchanged")',
    );
    await expect(card).toContainText(/unknown/i);
  });

  test('An unchanged observation yields no deltas, and a new day yields the full view.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(
      page.getByText('Since last turn'),
      'no card before the first change',
    ).toBeHidden();
    const recap = await advanceOneDay(page);
    await expect(
      recap.getByText(/What to do next/),
      'the new day opens the full morning view',
    ).toBeVisible();
  });

  test('Every delta expands to the rows behind it and can be reconciled against the full observation.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    test.fail(
      true,
      'gap: the card is a one-line count summary with no expand affordance and no reconcile view against the full observation (results OD-01: the engine delta mode is not even expressible in the published get_observation schema)',
    );
    await expect(
      card.getByRole('button', { name: /expand|open/i }).first(),
    ).toBeVisible();
    await expect(page.getByRole('region', { name: /reconcile/i })).toBeVisible();
  });

  test('Acting from a delta uses the same preview and confirmation as acting from the full view.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    test.fail(
      true,
      'gap: the delta lines are plain text with no link to the item they describe, so nothing can be acted on from the card',
    );
    await expect(card.getByRole('link').first()).toBeVisible();
  });

  test('The change card is replaced by the full morning view at a day boundary, never stacked as another diff.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    await expect(changeCard(page)).toBeVisible();
    test.fail(
      true,
      'gap: the day recap opens as a modal but the previous "Since last turn" diff card is left stacked behind it instead of being replaced by the full morning view (results OD-03: the delta baseline is the fidelity-projected view, so noisy jitter and per-tick missing draws can appear as changes)',
    );
    await expect(changeCard(page)).toBeHidden();
  });

  test('Each delta row is a button over a real id and expands with Enter; no id is typed by the player.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    test.fail(
      true,
      'gap: the card has no rows and no ids - it is a single sentence joining the count lines - so there is nothing to expand with Enter (results OD-05: record equality is JSON.stringify, so key order can fabricate a changed record)',
    );
    await expect(
      card
        .getByRole('button', { name: /[A-Z]+-\d+|notice|order/i })
        .first(),
    ).toBeVisible();
  });

  test('Acting from a delta shows the same preview and receipt as the full view, and the receipt reconciles with the updated card.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /Move the clock/ }).click();
    await previewThenConfirm(page, { actionId: 'advance-phase' });
    await closeAction(page);
    test.fail(
      true,
      'gap: there is no action path from a delta, so no delta preview or receipt exists to reconcile with the card',
    );
    await expect(page.getByText(/not reconciled/)).toBeVisible();
  });

  test('At 360 px the card and reconcile view have no horizontal overflow and rows keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    await noOverflow360(page);
    test.fail(
      true,
      "gap: there is no reconcile view, and the card's only control (Dismiss) is 32 px tall, below the 44 px target",
    );
    const height = await card
      .getByRole('button', { name: 'Dismiss' })
      .evaluate((button) => Math.round(button.getBoundingClientRect().height));
    expect(
      height,
      'the card controls keep a 44 px target',
    ).toBeGreaterThanOrEqual(44);
  });

  test('Axe reports no serious or critical violations with the reconcile view open; up/down signs are text, not color alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const recap = await advanceOneDay(page);
    await recap.getByRole('button', { name: /Start day/ }).click();
    const card = changeCard(page);
    await expect(card).toBeVisible();
    await expect(card).toContainText(/moved|Cash|alert|deadline/);
    test.fail(
      true,
      'gap: there is no reconcile view to open, so its axe state cannot be checked; signs in the card are text but there is no expandable row to carry them',
    );
    await expect(page.getByRole('region', { name: /reconcile/i })).toBeVisible();
    await axeClean(page);
  });
});
