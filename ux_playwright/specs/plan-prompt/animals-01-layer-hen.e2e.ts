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
      'gap: the Eggs tab is read-only - there is no Collect button, and the only pointer to the verb is the raw string perform_species_chore action=collect_eggs - while eggs per hen per day is printed as "not published"',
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
      'gap: housing is chosen only at purchase - there is no move/assign action for an existing flock, and neither option shows the range egg premium the engine applies',
    );
    await expect(office.getByText(/range premium/i)).toBeVisible({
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
      'gap: bedding age is a destructive badge past 7 days with no threshold explanation, no cost preview and no refresh action beside it',
    );
    await expect(office.getByRole('region', { name: 'Bedding' })).toBeVisible({
      timeout: 2_000,
    });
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
      'gap: no heat-stress warning card with an enabling action is shown for the flock',
    );
    await expect(office.getByText(/heat stress/i)).toBeVisible({
      timeout: 2_000,
    });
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
      'gap: no poultry batch is registered, so the lifecycle tab shows an empty list instead of a current stage, next stage and days-remaining timeline',
    );
    await expect(office.getByText(/next stage/i)).toBeVisible({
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
      'gap: the Sell tab shows only linked sale records, and the cull quote block is empty - cullQuote exists in herd-plan, but no recommendation states age, condition and health with a price',
    );
    await expect(office.getByText(/cull recommendation/i)).toBeVisible({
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
      "gap: the Manure desk is farm-wide; no holding row ties this flock's manure to an apply or sell action",
    );
    await expect(
      office.getByRole('region', { name: 'Flock manure' }),
    ).toBeVisible({ timeout: 2_000 });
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
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the refusal is a code and a blocked badge; no surface explains the next valid action in plain language',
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
      'gap: the flock header prints the raw herd id in monospace and the Eggs tab prints tool names; the plain species label exists but is used only on the farm board',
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
      'gap: the generic action form shows no unit chips for hens, dozen or ¢/dozen and does not mark its projections as estimates',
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
  });
});
