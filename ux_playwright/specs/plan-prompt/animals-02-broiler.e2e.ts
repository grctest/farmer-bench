import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice, openTray, runAction } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, plainLanguage } from '../../support/probes.ts';

/**
 * Broiler batch - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Poultry card with a batch strip (age,
 * weight, phase, FCR), a Batch detail screen, and suggestions such as "Your
 * batch is approaching market weight - book a sale".
 *
 * Analysis (Partially supported): a broiler flock lives on the shared herd page
 * with a ration switch warning and a sale gate, but the batch has no phase
 * stepper, no FCR or growth curve, no sale verb on its own tab, and a generic
 * empty state.
 *
 * Results (prompt_results/entity-readiness/animals/broiler): partially
 * functional; 7 active findings - 2 high, 4 medium, 1 low - carcass outlets
 * disagree on weight basis (B-F01) and overlapping batches share one herd
 * age/weight clock (B-F02).
 */
const prompt = loadPrompt('plan-prompt/animals-02-broiler.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can place, feed, care for and sell a batch without reading JSON or a tool name.', async ({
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
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Batch tab is a feedlot-only tab, so a broiler never sees BatchPanel even though avgWeightKg and readyForMarket are published for every herd - no phase strip or batch sale exists, and the readouts print tool names; B-F02 (High): placing a second batch resets the herd age/weight for all birds, and selling the heavy cohort leaves its weight behind for the young ones',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('region', { name: 'Batch placement' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Placement, ration switches and sale have a preview and confirmation.', async ({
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
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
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
      'gap: the first open chore proves the shared preview/confirmation, but there is no broiler placement or batch sale dialog on the flock page; B-F06 (Low): SPECIES_RATIONS.broiler.required lists all three phase SKUs, so an age-less caller scores a correct starter bin incomplete',
    );
    await expect(
      office.getByRole('region', { name: 'Placement preview' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The sale and payout appear in the journal/inbox and are inspectable.', async ({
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
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the opening flock sale is blocked by a treatment withdrawal and the cull quote block is empty, so no sale payout exists to inspect; B-F01 (High): the two processing outlets settle the same bird at 722c (markets, 72% dressing) versus 1,003c (farm, full live weight) before grade',
    );
    await expect(
      office.getByRole('region', { name: 'Sale settlement' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The UI never shows unrealized daily value for a growing batch as if it were cash or NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    // A growing batch must not publish a rising "worth today" figure.
    await expect(office.getByText(/worth today/i)).toHaveCount(0);
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    await expect(
      office
        .getByRole('region', { name: 'Poultry lifecycle' })
        .getByText(/worth today/i),
    ).toHaveCount(0);
  });

  test('The active ration phase and the phase boundaries are visible, with a warning for wrong-phase feeding.', async ({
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
      'gap: ration.phase is parsed but RationCard renders no phase chip and no age boundary - the only feedback is the post-commit "production dips for N more day(s)" card; stage-03: BROILER_PHASES cuts at 21 and 42 days and a wrong-phase bin costs 0.6 gain; B-F06 (Low): the age-less requirement is a trap',
    );
    await expect(
      office.getByRole('region', { name: 'Phase stepper' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A mid-cycle ration switch shows the transition penalty before it is applied.', async ({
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
      'gap: no ration-switch dialog previews the transition penalty before it is applied; stage-03: the 7-day switch penalty is a persisted health cost driven by feedLot.lastRationChange, not by a caller transitionDays label',
    );
    await expect(office.getByText(/transition penalty/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Heat, water and bedding problems surface before the batch is lost.', async ({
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
      'gap: no heat, water or bedding warning card with an enabling action is shown for the batch; B-F05 (Medium): the thermal band authority is species-blind - 32 C onset and 35 C mortality apply to a broiler and a beef cow alike, so broiler heat sensitivity is not encoded',
    );
    await expect(
      office.getByRole('region', { name: 'Heat and water watch' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/32 °C/)).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/35 °C/)).toBeVisible({ timeout: 2_000 });
  });

  test('Withdrawal blocks the Sell action and gives the days remaining.', async ({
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
      'gap: the blocked herd hides its sale actions, and no Sell button carries the days remaining on its face',
    );
    await expect(
      office.getByRole('button', { name: /^Sell .*day\(s\) remaining/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The sale quote shows grade, live weight and price per lb, and no control can override them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Sell tab has no Sell batch button and the cull quote block is empty - no grade, live weight or price per lb is shown, so nothing can prove the quote is not overridable; B-F01 (High): with 3.5 kg = 7.72 lb at 130c/lb the two outlets disagree by about 39%, and the farm outlet skips the weighed-pen gate',
    );
    await expect(
      office.getByRole('region', { name: 'Sale quote' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/130¢\/lb|130c\/lb/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Manure from the batch is visible and usable by the farm.', async ({
    page,
  }) => {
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
      "gap: the Manure desk is farm-wide; no holding row ties this batch's manure to an apply or sell action; B-F07 (Medium): the catalog prices manure at 2c/kg but no herd-to-lot sale outlet exists - only land application and paid removal",
    );
    await expect(
      office.getByRole('region', { name: 'Batch manure' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/2¢\/kg|2c\/kg/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('After sale, the next batch can start from the empty state in two clicks.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the empty lifecycle state has no "start the next batch" action, let alone a two-click restart; B-F02 (High): a second batch is accepted but corrupts the first batch\'s herd-level age and weight, so the cycle is not repeatable',
    );
    await expect(
      office.getByRole('button', { name: /Start the next batch/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Every number (head count, kg, FCR, price per lb) is bounded, unit-labelled and defaulted where safe; the sale estimate is marked estimate until the graded settlement posts.', async ({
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
      'gap: no FCR, daily gain or days-on-feed readout exists in the frontend even though the engine owns a broiler curve with 3.5 kg market weight, 63 days to market and 1.8 FCR; the placement form uses head min 1 default 1 instead of the species band, and no sale estimate is labelled estimate until graded; stage-01: the buy path enforces a 300 minimum and 2,500 cap at 400c/head; B-F04 (Medium): weightAtAgeKg jumps from 3.5 kg to the 4.2 kg mature weight at day 64',
    );
    await expect(action.getByText(/estimate until graded/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(action.getByText(/300/)).toBeVisible({ timeout: 2_000 });
    await expect(action.getByText(/2,500|2500/)).toBeVisible({ timeout: 2_000 });
  });

  test('The sale dialog shows cash before -> after and the grade/weight it is based on before the player commits.', async ({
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
      'gap: the review step shows no cash before -> after line and no grade/weight basis for a batch sale; B-F01 (High): the grade is state-derived, but the weight basis differs by outlet, so one quote cannot represent both',
    );
    await expect(action.getByText(/cash before\s*(->|→)\s*after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Confirming a sale ends on an in-dialog receipt with the settlement line and a "Start next batch" action.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the receipt is the generic action receipt with no batch settlement line (live weight, grade, price) and no "Start next batch" action; B-F01/B-F04: the settlement weight basis depends on the outlet and the advisory curve overstates weight after day 63',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page.getByRole('dialog').getByRole('button', {
        name: 'Start next batch',
      }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('No engine id, JSON or raw tool name appears on the batch screen; pen and buyer are pickers with human labels.', async ({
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
      'gap: the flock page prints the raw herd id and tool names, and pen/buyer choices are action buttons rather than labelled pickers; B-F02: one herd-level age stamp cannot represent two broiler cohorts, so no picker can show which batch it targets',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('region', { name: 'Pen and buyer pickers' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if a rising "worth today" figure ever appeared for the live batch or if withdrawal stopped blocking the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    await expect(office.getByText(/worth today/i)).toHaveCount(0);
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    await expect(
      office
        .getByRole('region', { name: 'Sale gate' })
        .first()
        .getByText('Treatment withdrawal'),
    ).toBeVisible();
  });
});
