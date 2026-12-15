import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice, openTray, runAction } from '../../support/flows.ts';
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
      'gap: the Batch tab is the only pen-specific surface and it admits it has no grade forecast, finish curve, phase, days on feed, ADG or FCR - though the engine owns the 380 -> 650 kg, 180-day, 1.5 kg/day, FCR 6 curve',
    );
    await expect(office.getByRole('region', { name: 'Phase strip' })).toBeVisible(
      { timeout: 2_000 },
    );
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
      'gap: only the shared action dialog is proven; no placement or graded pen sale dialog exists',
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
      'gap: no pen settlement exists on the opening flock, so no carcass settlement can be inspected',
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
      'gap: ration.phase is parsed but no pen component renders it, so a starter-grower-finisher gap cannot be seen or penalized in the UI',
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
      'gap: the pen facility is create-only and its display name embeds the raw id - there is no assign/move verb and no CFO compliance character on the housing choice',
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
      'gap: no grass-only cap warning exists in the pen UI - the grade cap is never stated while the mix is built, and the ration components are free "More arguments" fields rather than required slots with stock on hand',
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
      'gap: no heat or water warning card with an enabling action is shown for the pen',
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
      'gap: the blocked pen hides its slaughter actions, and no Sell button carries the days remaining on its face',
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
      'gap: multiple herds render as cards but there is no comparison of two pens, and no second finishing cycle is offered',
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
      "gap: the Manure desk is farm-wide; no holding row ties this pen's manure to an apply or sell action",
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
      'gap: no pen form exists with bounded head/kg/price/day fields, and no projection is labelled an estimate until settlement',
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
      'gap: the review step shows no cash before -> after line and no pen-capacity, grade-cap or withdrawal consequence',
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
      'gap: the settlement is whatever OutcomeBanner prints from result details - no carcass ticket with grade, weight, price per lb or a grade explanation',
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
      'gap: the pen page prints the raw herd id and tool names, and facility/buyer choices are action buttons rather than labelled pickers',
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
      'gap: no grade forecast or phase-gap penalty exists, so this test cannot yet fail when either disappears',
    );
    await expect(office.getByText(/grade forecast/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
