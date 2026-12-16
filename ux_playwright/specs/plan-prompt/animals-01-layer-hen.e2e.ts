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
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  noEngineIds,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Laying-hen flock - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Poultry" card on the farmstead map and a
 * Flock detail screen, plus suggestion cards ("Your hens are laying well -
 * collect and sell eggs"), journal entries and inbox results.
 *
 * Analysis (Partially supported): a layer flock gets Poultry tabs, an egg-lay
 * readout and a batch timeline, but the screen never shows eggs per hen per
 * day, the range premium, a collect or sell verb, or a cull recommendation.
 *
 * Results (prompt_results/entity-readiness/animals/layer-hen): partially
 * functional; 7 active findings - 1 high, 5 medium, 1 low - the flock loop
 * exists end to end but registration penalises lay (L-F01) and spent-hen
 * pricing is inverted (L-F02).
 */
const prompt = loadPrompt('plan-prompt/animals-01-layer-hen.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, house, feed, collect and sell eggs without reading JSON or a tool name.', async ({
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
    await office.getByRole('tab', { name: 'Eggs' }).click();
    await expect(office.getByRole('region', { name: 'Eggs' })).toBeVisible();
    await expect(office.getByText(/Eggs ready/)).toBeVisible();
    await expect(office.getByText(/Laying head/)).toBeVisible();
    await expect(office.getByText(/Lay multiplier/)).toBeVisible();
    test.fail(
      true,
      'gap: the Eggs tab is read-only - there is no Collect button, and the only pointer to the verb is the raw string perform_species_chore action=collect_eggs - while eggs per hen per day is printed as "not published"; stage-07: collect_eggs books only the accrual the nightly tick already produced and never mints eggs',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('region', { name: 'Egg chain' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Buying hens, selling eggs/hens and any treatment show a preview and a confirmation.', async ({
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
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
  });

  test('Every result appears in the journal/inbox and can be inspected from the flock screen.', async ({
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
  });

  test('The range egg premium and the confinement alternative are shown before housing is chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('region', { name: 'Housing' })).toBeVisible();
    test.fail(
      true,
      'gap: housing is chosen only at purchase - there is no move/assign action for an existing flock, and neither option shows the range egg premium the engine applies; stage-02: the premium is 1.12 for a free-range seam, decided from the persisted lot origin, and confinement earns none',
    );
    await expect(office.getByText(/range premium/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/1\.12|\+12%/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Stale bedding is visible with days elapsed and an enabling action before health falls.', async ({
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
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: bedding age is a destructive badge past 7 days with no threshold explanation, no cost preview and no refresh action beside it; stage-02: stale bedding (>7 days) costs 0.25 health/day plus a 0.25 poultry extra, and bedding refresh rides on the poultry manage_litter chore',
    );
    await expect(office.getByRole('region', { name: 'Bedding' })).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/7 days/).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /refresh bedding|manage litter/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A treatment withdrawal visibly blocks the Sell button and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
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

  test('Heat warning appears before mortality rises, with an action the player can take.', async ({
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
      'gap: no heat-stress warning card with an enabling action is shown for the flock; L-F07 (Medium): the thermal authority is species-blind - HEAT_BANDS at 32 C for intake/health and 35 C for mortality apply to a layer and a beef cow alike, so poultry heat sensitivity is not encoded',
    );
    await expect(office.getByText(/heat stress/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/32 °C/)).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/35 °C/)).toBeVisible({ timeout: 2_000 });
  });

  test('The lifecycle timeline shows the current stage, next stage and days remaining.', async ({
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
      'gap: no poultry batch is registered, so the lifecycle tab shows an empty list instead of a current stage, next stage and days-remaining timeline; L-F01 (High): registration is a strict lay penalty - the unregistered flock already produces the full catalog rate, while a registered one is multiplied by at most 1 (about 0.41 at the default 12 h light)',
    );
    await expect(office.getByText(/next stage/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/21 days/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Spent-hen cull recommendations state age/condition/health reasons and a quote.', async ({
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
      'gap: the Sell tab shows only linked sale records, and the cull quote block is empty - cullQuote exists in herd-plan, but no recommendation states age, condition and health with a price; L-F02 (Medium): the 150c catalog floor makes the months-late discount inert and a spent hen (150c) out-prices a prime hen (120c at BCS 3)',
    );
    await expect(office.getByText(/cull recommendation/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/months late/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The manure the flock produces is visible in holdings and can be applied or sold.', async ({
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
      "gap: the Manure desk is farm-wide; no holding row ties this flock's manure to an apply or sell action; L-F05 (Medium): the catalog prices manure at 2c/kg but no herd-to-lot sale outlet exists - only land application and paid removal",
    );
    await expect(
      office.getByRole('region', { name: 'Flock manure' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/2¢\/kg|2c\/kg/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A failed purchase or sale leaves the farm unchanged and explains the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'sell', herd_id: 'H-999', head: 1 },
        },
      ]);
      expect(
        result.ok,
        'a sale of a herd that does not exist is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused sale leaves cash unchanged',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    const starter = await createSession(request);
    try {
      const single = await submitTurn(request, starter.sessionId, [
        { name: 'buy_livestock', args: { species: 'layer', head: 1 } },
      ]);
      expect(
        single.ok,
        'the advertised 60-head starter is not enforced: one hen is accepted today',
      ).toBe(true);
      // L-F03: the ideal is a 60-head purchase minimum.
      const below = await submitTurn(request, starter.sessionId, [
        { name: 'buy_livestock', args: { species: 'layer', head: 59 } },
      ]);
      expect(
        below.ok,
        'a 59-hen purchase is below the advertised 60-head starter',
      ).toBe(false);
      expect(below.code).toBe('BATCH_BELOW_MINIMUM');
    } finally {
      await stopSession(request, starter.sessionId);
    }
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the refusal is a code and a blocked badge; no surface explains the next valid action in plain language; L-F03 (Medium): animals.json advertises a 60-head starter but HERD_MIN_CAPACITY_CAPS has no layer key, so a one-hen flock is accepted',
    );
    await expect(office.getByText(/next valid action/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, JSON or engine id appears on the flock screen; flock, field and buyer pickers show human labels.', async ({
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
      'gap: the flock header prints the raw herd id in monospace and the Eggs tab prints tool names; the plain species label exists but is used only on the farm board; stage-01: the entity is "Laying hen" and the plain label helper exists at species-label.ts, just unused on the flock screen',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('region', { name: 'Flock pickers' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Every number in the buy, treat and sell dialogs is bounded, unit-labelled ("hens", "dozen", "¢/dozen") and defaulted where safe; estimates are labelled.', async ({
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
      'gap: the generic action form shows no unit chips for hens, dozen or ¢/dozen and does not mark its projections as estimates; stage-01: head is a bounded whole number with a 1,500 species cap, and the catalog purchase price is 350c/head',
    );
    await unitsOnNumbers(page);
    await expect(action.getByText(/hens.*dozen.*¢\/dozen/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The confirm dialog shows cash before -> after and the one consequence that matters before the player commits.', async ({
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
      'gap: the review step shows no cash before -> after line and no single consequence line above the confirm button',
    );
    await expect(action.getByText(/cash before\s*(->|→)\s*after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Confirming ends on an in-dialog receipt with the outcome, money lines and "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the receipt is the generic action receipt with no egg-sale settlement line (dozens, grade, price) and no flock reference',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page.getByRole('dialog').getByRole('region', {
        name: 'Egg sale receipt',
      }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if the withdrawal stopped blocking the Sell button or if the range premium disappeared from the housing choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('tab', { name: 'Home' })).toBeVisible();
    test.fail(
      true,
      'gap: no housing choice shows the range egg premium, so this test cannot yet fail when the premium disappears from it',
    );
    await expect(office.getByText(/range premium/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/1\.12|\+12%/).first()).toBeVisible({
      timeout: 2_000,
    });
  });
});
