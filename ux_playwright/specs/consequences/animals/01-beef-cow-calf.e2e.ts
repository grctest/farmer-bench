import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../../support/probes.ts';

/**
 * Consequence audit: beef cow and calf - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk herd page (condition,
 * reserves, care, health, breeding, products, sale), the care-due card, the vet
 * dialog, the calving assistant, the disposal card, and the sale gate on every
 * outlet.
 *
 * Analysis (Partially supported): the Animals desk renders a beef herd page
 * with a condition gauge, feed and water reserve meters, a reproduction
 * timeline, withdrawal clocks and an ordered sale gate, but the calving
 * assistant, spread panel, disposal economics, buyer refusal reasons and any
 * condition trend are missing.
 *
 * Results (prompt_results/consequences/animals/01-beef-cow-calf): overall
 * Partially functional; gates 3/10 strict pass (5, 7, 8 and 9 pass with
 * caveats; 4, 6 and 10 partially functional); findings 2 medium, 6 low -
 * shared-water contact is never passed (L-03), per-head hunger tiers are
 * computed but unpublished (L-02) and multi-carcass disposal is priced from
 * the newest death (M-02).
 */
const prompt = loadPrompt('consequences/animals/01-beef-cow-calf.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The herd board card for the first herd on the farm. */
function herdCard(office: Locator): Locator {
  return office.getByRole('group', { name: /^Herd / }).first();
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The herd card shows condition and reserves declining before mortality.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = herdCard(office);
    await expect(card).toBeVisible();
    // The card already publishes the reserve slope: an empty reserve is named
    // with the consequence, before any animal dies.
    await expect(card.getByText(/Feed: .*ration or restock/)).toBeVisible();
    await expect(card.getByText(/Water: .*refill troughs/)).toBeVisible();
    await card.getByRole('button', { name: /Open herd page for/ }).click();
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    await expect(meters).toBeVisible();
    await expect(
      meters.getByRole('progressbar', { name: 'Feed days remaining' }),
    ).toBeVisible();
    await expect(
      meters.getByRole('progressbar', { name: 'Water days remaining' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: L-02 and Gate 6 (Partially functional) - condition and reserves are single current gauges (MetricGauge draws one value and one bar) and the per-head hunger tier is never surfaced, with no 14-day sparkline or pre-mortality history, so the slope before the cliff cannot be seen',
    );
    await expect(
      office.getByRole('region', { name: /condition trend/i }),
    ).toBeVisible();
  });

  test('A warning names the cause, severity, affected ids, deadline and enabling action before irreversible loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The sale block names its cause and the days left, and the care-due card
    // names the due chores with the day they fell due.
    await expect(office.getByText('Sale blocked').first()).toBeVisible();
    await expect(office.getByText(/blocks this sale/).first()).toBeVisible();
    await expect(office.getByText(/day\(s\) remaining/).first()).toBeVisible();
    await expect(office.getByText(/Care due: /).first()).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (Partially functional) - the warning names the cause and days left, but not the severity or affected ids, and the enabling action is a raw tool token (manage_livestock action:feed), not a player verb with a button; the care-due card also sits only on the herd board and disappears on the herd page; L-02 leaves the hunger tier unpublished',
    );
    await expect(office.getByText(/condition will fall tonight/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Feed / }).first(),
    ).toBeVisible();
    await expect(office.getByText(/manage_livestock action:/)).toBeHidden();
  });

  test('Recovery is reachable, charged once and leaves residual damage visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    // Recovery verbs exist on the herd board and the clocks they start are
    // published on the Health tab.
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    await expect(office.getByText('Treatment withdrawal').first()).toBeVisible();
    test.fail(
      true,
      'gap: a treatment can post a clock, but no recovery record reconciles the single charge against the residual damage the herd keeps afterwards',
    );
    await expect(office.getByText(/residual damage/i)).toBeVisible();
  });

  test('Every outlet consumes the same withdrawal, quarantine and condition gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    // The ordered gate already lists every check with its honest state.
    for (const row of [
      'Movement standstill',
      'Quarantine',
      'Treatment withdrawal',
      'Movement certificate',
      'Traceability',
      'Buyer test',
    ]) {
      await expect(gate.getByText(row, { exact: true })).toBeVisible();
    }
    await expect(gate.getByText('Blocked').first()).toBeVisible();
    await expect(gate.getByText(/day\(s\) left/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the gate is a single herd banner, not a per-outlet list, so nothing proves every outlet consumes the same withdrawal, quarantine and condition truth',
    );
    await expect(
      office.getByRole('region', { name: 'Sale outlets' }),
    ).toBeVisible();
  });

  test('Disposal charges are visible and do not silently compound unseen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no disposal card, carcass count or compounding charge; the disposal clock and its preview are published by the engine but only dumped as a raw engine slice in the Market desk',
    );
    await expect(
      office.getByRole('region', { name: 'Disposal card' }),
    ).toBeVisible();
    await expect(office.getByText(/tonight's charge/i)).toBeVisible();
  });

  test('Damage and records survive the year boundary.', async ({ page }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'History' }).click();
    // Records are kept for the current run, and they are inspectable.
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Gate 5 (Pass with caveats) carries every clock across the rollover in the engine, but the History tab lists linked records for the current session only; there is no year-boundary diff or carried-damage record',
    );
    await expect(
      office.getByRole('region', { name: 'Year boundary' }),
    ).toBeVisible();
  });

  test('Feed, water, vet and treatment dialogs end in a receipt with the posted cost, the state after and any withdrawal started; "Do another" keeps the herd selected.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await action.getByRole('button', { name: 'Review' }).click();
    // The review step does answer with the state before and after, and with
    // an honest refusal instead of a silent no-op.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(action.getByText(/before = after|State /).first()).toBeVisible();
    test.fail(
      true,
      'gap: the feed dialog is a generic tool form; its receipt carries no posted cost, no state after and no withdrawal started, and there is no "Do another" that keeps the herd selected',
    );
    await expect(action.getByRole('button', { name: 'Do another' })).toBeVisible();
    await expect(action.getByText(/posted cost/i)).toBeVisible();
  });

  test("Every quantity is bounded and unit-labelled (kg feed, L water, 0-24 h assist window) and defaults to the reserve gap or the day's need.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).click();
    const action = page.getByRole('dialog').last();
    // The herd is preselected with a readable label; the form publishes no
    // quantity at all, so nothing can be bounded or defaulted yet.
    await expect(action.getByLabel('Target')).toContainText('H-001');
    await expect(action.getByText('layer · 60 head', { exact: true })).toBeVisible();
    // Engine authority (verification #1-#3): the purchase is bounded by the
    // species minimum and cap, and the starter reserve is the documented one.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const bought = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'beef_cow_calf', head: 6 } },
      ]);
      expect(
        bought.ok,
        `the 6-head beef purchase should succeed: ${bought.code}`,
      ).toBe(true);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        (after.context?.finance?.cashCents ?? 0) - cashBefore,
        'the purchase posts 900,000c of herd plus 6,480c of starter feed',
      ).toBe(-906_480);
      const tooMany = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'beef_cow_calf', head: 41 } },
      ]);
      expect(tooMany.ok, 'buying past the 40-head cap is refused').toBe(false);
      expect(tooMany.code).toBe('HOUSING_CAP_EXCEEDED');
      const tooFew = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'beef_cow_calf', head: 5 } },
      ]);
      expect(tooFew.ok, 'buying below the 6-head minimum is refused').toBe(false);
      expect(tooFew.code).toBe('BATCH_BELOW_MINIMUM');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      "gap: the feed form has no kg quantity input, no reserve-gap default and no day's-need basis, and there is no 0-24 h assist window anywhere on the herd surface",
    );
    await expect(action.getByText(/reserve gap/i)).toBeVisible();
    await expect(
      action.getByRole('spinbutton', { name: /feed/i }),
    ).toBeVisible();
  });

  test('Herd, animal and buyer fields are pickers with readable labels; no raw id is typed on any care or sale surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = herdCard(office);
    // The herd is shown with a readable label, and the care form preselects it.
    await expect(card.getByText('H-001')).toBeVisible();
    await expect(card.getByText('Layer')).toBeVisible();
    await card.getByRole('button', { name: /Open herd page for/ }).click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByLabel('Target')).toContainText(/H-001 · layer/);
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the herd board prints raw engine identifiers (H-001, husbandry_task, feed_reserve_empty), and there is no animal or buyer picker - care actions open free-form tool dialogs',
    );
    await noEngineIds(page);
  });

  test('The herd page at 360 px has no horizontal overflow and every action target is at least 44 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await noOverflow360(page, { dialog: true });
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: the herd page uses size="sm" buttons (28 px) below the 44 px touch target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations on the herd page with the vet and calving dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and the herd page has no vet or calving dialog to open; the calving assistant is a passive timeline entry only',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /Assist calving/i }),
    ).toBeVisible();
  });
});
