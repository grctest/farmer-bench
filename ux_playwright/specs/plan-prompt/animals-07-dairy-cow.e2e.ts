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
import { unitsOnNumbers } from '../../support/probes.ts';

/**
 * Dairy cow - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Dairy barn card on the map; a Herd detail
 * screen; a bulk-tank widget in the HUD; daily milking suggestion; a
 * milk-check inbox card.
 *
 * Analysis (Partially supported): the Dairy desk already exposes the bulk-tank
 * gauge with engine marks, the milk-sale gate, SCC/mastitis/components and the
 * dairy verbs, and the herd page adds a milking tab, but the daily milking
 * rhythm, the four-part TMR, the 2x/3x trade-off, the 305/60 lactation calendar,
 * the graded milk check and the HPAI banner have no player surface.
 *
 * Results (prompt_results/entity-readiness/animals/dairy-cow): partially
 * functional; 15 findings - 2 high, 6 medium, 7 low - milk is priced 2.2x its
 * documented anchor (DC-03) and a mature cow cannot re-breed for 450 days after
 * calving (DC-04).
 */
const prompt = loadPrompt('plan-prompt/animals-07-dairy-cow.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can milk, cool, feed, treat and ship milk without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No milking herd yet/)).toBeVisible();
    await expect(office.getByText('Dairy actions')).toBeVisible();
    test.fail(
      true,
      'gap: the opening farm has no dairy herd, so milking, cooling, feeding, treating and shipping are not offered at all; stage-07: the milking chore is real and priced, and 3x milking raises milk 15% while doubling the mastitis hazard (0.008 vs 0.004/day)',
    );
    await expect(
      office.getByRole('region', { name: 'Milking schedule' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Milking, treatment and shipping show a preview and confirmation.', async ({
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
    test.fail(
      true,
      'gap: only the shared action dialog is proven; no milking, treatment or milk-ship dialog exists; DC-05 (Medium): mastitis-antibiotic withdrawal is 96 ticks in the product table, 16 ticks in the health programme and 72-96 h calibrated - the 96-hour discard was copied as 96 ticks',
    );
    await expect(
      page.getByRole('dialog', { name: /Ship milk/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The milk check and its docks appear in the journal/inbox and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No milking herd yet/)).toBeVisible();
    test.fail(
      true,
      'gap: no milk check has been produced - there is no dairy herd - so no check or dock can be inspected; DC-03 (High): milk is 42c/lb in the catalog while its own note anchors $19/cwt = 19c/lb; DC-02 (Medium): collection dumps above 400k SCC while settlement only rejects at 750k',
    );
    await expect(office.getByRole('region', { name: 'Milk check' })).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('The tank temperature gauge shows the 3/4/9°C thresholds and the dump consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No milking herd yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the tank gauge is a 0-20 bar with no 3/4/9 ticks - MetricGauge is called with max 20 and no min/target, so the thresholds live in a paragraph - and tankBand calls 9.5 °C "Warm" though the engine dumps at 9 °C; stage-02: target 3 °C, safe max 4 °C, full dump 9 °C and a +3 °C rise per tick without cooling',
    );
    await expect(
      office.getByRole('region', { name: 'Bulk tank gauge' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/dump risk/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The TMR shows all four components as required.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No milking herd yet/)).toBeVisible();
    test.fail(
      true,
      'gap: no TMR four-slot picker exists - the engine requires four components but the card is a generic ration readout with no per-component stock or missing state, and no heat-intake note; stage-03: the four required components are hay, silage, cattle-grain and mineral-mix (a bare tmr-ration label scores 0.75), and a missing component cuts milk and health',
    );
    await expect(office.getByRole('region', { name: 'TMR ration' })).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('Mastitis and SCC are visible and drive the price before the player ships.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/No milking herd yet/)).toBeVisible();
    test.fail(
      true,
      'gap: milkGrade and component pricing are engine-only at settlement, so no SCC band or mastitis card ties either to the price before shipping; DC-02 (Medium): two SCC authorities (400k collection limit vs 350-500k penalty / 750k reject at settlement); DC-06 (Medium): each calving permanently raises the milk base by one head because newborns count as milking head',
    );
    await expect(
      office.getByRole('region', { name: 'Mastitis and SCC panel' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('All three withdrawal clocks (injectable, feed, milk discard) are shown separately.', async ({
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
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Dairy desk shows one withdrawal line and the sale gate has one withdrawal row; the three clocks appear only partly, in the herd Health tab via TreatmentClockList; DC-05 (Medium): the mastitis milk-discard value is inconsistent across three authorities',
    );
    await expect(
      office.getByText(/injectable.*feed.*milk discard/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain language.', async ({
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
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    test.fail(
      true,
      'gap: the gate names only standstill, quarantine and withdrawal - HPAI has no banner, and TEMPERATURE and SCC never appear with a plain-language enabling action; DC-08 (Medium): a vet visit can clear the HPAI disease/quarantine while the 14-day milk hold remains; DC-02: the SCC block and the SCC price disagree',
    );
    await expect(
      office.getByText(/WITHDRAWAL.*TEMPERATURE.*SCC/),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Dry-off at the right day is prompted and its consequence is explained.', async ({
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
      'gap: lactationDay and calvingDue are printed but there is no 305/245/60 calendar or Wood curve, and no dry-off due chip; DC-01 (Medium): the live dry-off is day 245 (305-60), so the dry period is 120 days and the published 305-day RHA is unreachable; DC-04 (High): the age clock resets at calving so re-breed waits 450 days',
    );
    await expect(
      office.getByRole('region', { name: 'Dry-off prompt' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Milk, calf and cull-cow sales are distinct.', async ({ page }) => {
    await startFarm(page);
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
    test.fail(
      true,
      'gap: the sell tab has no milk check, calf card or cull-cow quote - only an empty cull quote block; stage-08/09: milk, beef-calf (150,000c/head) and cull-cow (140,000c/head) are distinct products with state-derived grades, and DC-03 contests the milk anchor',
    );
    await expect(
      office.getByRole('region', { name: 'Milk check preview' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Manure is visible and usable.', async ({ page }) => {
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
      "gap: the Manure desk is farm-wide; no holding row ties this herd's manure to an apply or sell action; stage-10: the engine accrues 25 kg/head/day and the storage mass-conservation invariant reconciles applications",
    );
    await expect(office.getByRole('region', { name: 'Herd manure' })).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('Every number (litres, °C, SCC, ¢) is bounded, unit-labelled and formatted; the milk-check net is an estimate until the settlement posts.', async ({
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
      'gap: the generic action form shows no bounded litre/temperature/SCC/cent controls and no milk-check net marked estimate until settlement; stage-01: dairy head is 6-40 at 200,000c/head; DC-03 (High): the milk price is 2.2x its documented anchor, so any net estimate is built on a contested number',
    );
    await unitsOnNumbers(page);
    await expect(action.getByText(/estimate until settlement/i)).toBeVisible({
      timeout: 2_000,
    });
    const { sessionId } = await createSession(page.request);
    try {
      const below = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'dairy_cow', head: 5 } },
      ]);
      expect(
        below.ok,
        'a 5-cow dairy purchase is below the 6-head minimum',
      ).toBe(false);
      expect(below.code).toBe('BATCH_BELOW_MINIMUM');
      expect(JSON.stringify(below)).toMatch(/"min":\s*6/);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The ship dialog shows current tank state, withdrawal and SCC beside the choice, plus cash before -> after, before commitment.', async ({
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
      'gap: the review step shows no tank state, withdrawal, SCC or cash before -> after block beside the confirm choice; DC-02/DC-03: the SCC and price shown would have to come from the same authority as settlement to be honest',
    );
    await expect(action.getByText(/cash before\s*(->|→)\s*after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The milk check ends on an in-dialog receipt listing every dock, and also lands in the inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the generic receipt carries no milk-check lines (grade, components, SCC, each dock, net) and no tank reset line; DC-03 (High): at 42c/lb every dock line is computed on a price 2.2x the Class III anchor',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Milk check receipt' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A blocked shipment names WITHDRAWAL, TEMPERATURE or SCC in plain words with the enabling action.', async ({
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
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    test.fail(
      true,
      'gap: the gate names the withdrawal only, with no TEMPERATURE or SCC reason and no plain-language enabling action; DC-02 (Medium): the collection limit is 400k SCC but settlement rejects only at 750k',
    );
    await expect(gate.getByText(/SCC/)).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if the tank stopped warning before 9°C or if a withdrawal clock stopped blocking the ship action.', async ({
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
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    test.fail(
      true,
      'gap: no tank temperature warning exists (no dairy herd or bulk tank), so this test cannot yet fail when the warning disappears; stage-02: the engine dumps at 9 °C with a real loss, and DC-05 shows the withdrawal clocks disagree, so the blocking behaviour itself is not yet one truth',
    );
    await expect(
      office.getByRole('region', { name: 'Bulk tank gauge' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/dump risk/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
