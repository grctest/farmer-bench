import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  runAction,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, unitsOnNumbers } from '../../support/probes.ts';

/**
 * Feedlot pen - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle pen card with head, average weight,
 * days on feed and phase chip; a Pen detail screen; suggestions like "Pen
 * ready to finish - book a sale".
 *
 * Analysis (Partially supported): a feedlot pen gets a Batch tab with weight
 * and market readiness plus a sale gate, but the phase arc, FCR, finish curve,
 * grade forecast and the graded settlement ticket are all missing.
 *
 * Results (prompt_results/entity-readiness/animals/feedlot-cattle): partially
 * functional; 8 active findings - 3 high, 4 medium, 1 low - the beef_feedlot
 * alias is rejected (FF-F01), the age-based phase bands penalize the finisher
 * (FF-F02) and the two carcass outlets settle different weights (FF-F03).
 */
const prompt = loadPrompt('plan-prompt/animals-04-feedlot-cattle.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can place, feed, finish and sell a pen without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('tab', { name: 'Home' })).toBeVisible();
    test.fail(
      true,
      'gap: the Batch tab is the only pen-specific surface and it admits it has no grade forecast, finish curve, phase, days on feed, ADG or FCR - though the engine owns the 380 -> 650 kg, 180-day, 1.5 kg/day, FCR 6 curve; FF-F02 (High): a 180-day finish from purchase age 180 ends at age 360, always in grower (<= 365), so declaring finisher costs the 0.8 gap factor for the whole finish',
    );
    await expect(office.getByRole('region', { name: 'Phase strip' })).toBeVisible(
      { timeout: 2_000 },
    );
    const { sessionId } = await createSession(page.request, { seed: '14' });
    try {
      const over = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 61 } },
      ]);
      expect(over.ok, 'the pen cap is 60 head').toBe(false);
      expect(over.code).toBe('HOUSING_CAP_EXCEEDED');
      // FF-F01: the advertised alias should resolve to the same pen.
      const alias = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'beef_feedlot', head: 6 } },
      ]);
      expect(alias.ok, 'the advertised beef_feedlot alias resolves').toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Placement and sale have a preview and confirmation; the sale shows grade, weight and price.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
    test.fail(
      true,
      'gap: only the shared action dialog is proven; no placement or graded pen sale dialog exists; FF-F03 (High): the two carcass outlets disagree on the weight basis (62% dressing at markets versus full live weight at the farm outlet)',
    );
    await expect(
      page.getByRole('dialog', { name: /Sell pen/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The carcass settlement lands in the journal/inbox and is inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'History' }).click();
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pen settlement exists on the opening flock, so no carcass settlement can be inspected; FF-F03 (High): one steer has two prices, so the settlement is not one settled truth',
    );
    await expect(
      office.getByRole('region', { name: 'Pen settlement' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The three-phase sequence and any gap penalty are visible as player concepts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(office.getByRole('region', { name: 'Ration' })).toBeVisible();
    test.fail(
      true,
      'gap: ration.phase is parsed but no pen component renders it, so a starter-grower-finisher gap cannot be seen or penalized in the UI; FF-F02 (High): the Night authority does apply 0.8/0.6, but the expected phase is age-based, so the documented sequence is unreachable in the canonical 180-day finish',
    );
    await expect(
      office.getByRole('region', { name: 'Phase strip' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Facility capacity and its compliance character are shown before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Housing' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the pen facility is create-only and its display name embeds the raw id - there is no assign/move verb and no CFO compliance character on the housing choice; FF-F06 (Medium): the guide publishes no facility capacities (600-head confinement barn, 1,000-head open lot), CFO class, THI or pen condition before cash is committed',
    );
    await expect(
      office.getByRole('region', { name: 'Pen facility' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A grass-only ration warns that the grade will be capped before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(office.getByRole('region', { name: 'Ration' })).toBeVisible();
    test.fail(
      true,
      'gap: no grass-only cap warning exists in the pen UI - the grade cap is never stated while the mix is built, and the ration components are free "More arguments" fields rather than required slots with stock on hand; FF-F05 (Medium): the grade reads only the current bin, so 170 hay-only days plus one grain feeding grades as grain-finished',
    );
    await expect(office.getByText(/grade cap/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Heat and water problems surface before gain collapses.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no heat or water warning card with an enabling action is shown for the pen; stage-02/04: pen condition is a live gain authority (clean 1, wet 0.95, muddy 0.85, frozen 0.75) and heat starts at 32 C with mortality at 35 C',
    );
    await expect(
      office.getByRole('region', { name: 'Heat and water watch' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Withdrawal blocks slaughter and states the remaining days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    await expect(
      office.getByText(/day(\(s\))?s? remaining/i).first(),
    ).toBeVisible();
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    test.fail(
      true,
      'gap: the blocked pen hides its slaughter actions, and no Sell button carries the days remaining on its face; stage-05: the unified gate refuses medicated animals at both carcass outlets, and clinical sickness is a hard refusal',
    );
    await expect(
      office.getByRole('button', { name: /^Sell .*day\(s\) remaining/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Two pens can be compared and a second finishing cycle is possible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: multiple herds render as cards but there is no comparison of two pens, and no second finishing cycle is offered; FF-F02 (High): the phase trap repeats every finishing period, so a second cycle inherits the same wrong expected phase',
    );
    await expect(
      office.getByRole('region', { name: 'Pen comparison' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Manure from the pen is visible and usable.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided spread' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the Manure desk is farm-wide; no holding row ties this pen's manure to an apply or sell action; FF-F07 (Medium): the catalog prices manure at 2c/kg but no herd-to-lot sale outlet exists - only land application and paid removal",
    );
    await expect(office.getByRole('region', { name: 'Pen manure' })).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('Every number (head, kg, price per lb, days on feed) is bounded, unit-labelled and defaulted; projections are labelled estimates until the carcass settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no pen form exists with bounded head/kg/price/day fields, and no projection is labelled an estimate until settlement; stage-01: the buy path enforces a 60-head cap at 120,000c/head and persists a 380 kg / 180-day placement; FF-F04 (Medium): weightAtAgeKg(feedlot, 180) returns 650 kg, 270 kg above the 380 kg actually placed',
    );
    await unitsOnNumbers(page);
    await expect(
      action.getByText(/estimate until settlement/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The placement and sale dialogs show cash before -> after and the one consequence that matters (pen capacity, grade cap, withdrawal) before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the review step shows no cash before -> after line and no pen-capacity, grade-cap or withdrawal consequence; FF-F03/FF-F05: the grade band cannot be honest while the outlet weight basis differs and the ration history is not persisted',
    );
    await expect(action.getByText(/cash before\s*(->|→)\s*after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The settlement ends on an in-dialog ticket with grade, weight, price per lb and the explanation, and also posts to the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the settlement is whatever OutcomeBanner prints from result details - no carcass ticket with grade, weight, price per lb or a grade explanation; FF-F03 (High): at 650 kg the outlets settle 186,577c (markets) versus 300,930c (farm) before grade',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Carcass ticket' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Facility and buyer are pickers showing capacity and compliance character, never raw ids.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('tab', { name: 'Home' })).toBeVisible();
    test.fail(
      true,
      'gap: the pen page prints the raw herd id and tool names, and facility/buyer choices are action buttons rather than labelled pickers; FF-F06 (Medium): the facility display name embeds the raw id and the guide has no capacity or CFO character to show',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('region', { name: 'Facility and buyer pickers' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if a grass-only ration stopped capping the grade forecast or if the phase-gap penalty stopped showing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(office.getByRole('region', { name: 'Ration' })).toBeVisible();
    test.fail(
      true,
      'gap: no grade forecast or phase-gap penalty exists in the UI, so this test cannot yet fail when either disappears; FF-F05 (Medium): the grass-only cap is live but launderable by one grain feeding, and FF-F02 makes the phase-gap penalty punish the correct finisher declaration',
    );
    await expect(office.getByText(/grade forecast/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
