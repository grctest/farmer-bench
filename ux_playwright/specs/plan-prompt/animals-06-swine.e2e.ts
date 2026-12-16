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
 * Swine herd - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Swine barn card on the map; a Herd detail
 * screen; alerts for missing soy, heat, standstill; sow and piglet suggestion
 * cards.
 *
 * Analysis (Partially supported): the swine herd shares the herd page with a
 * ration completeness card, a litter panel and a sale-gate banner, but the four
 * ration slots are plain text, the sow calendar and farrowing flow are absent,
 * and the standstill has no radius or trace-back lock.
 *
 * Results (prompt_results/entity-readiness/animals/swine): partially functional;
 * 14 findings - 1 high, 7 medium, 6 low - a paid vet visit clears an ASF/PRRS
 * lock early (SW-H1) and buy-to-finish is unprofitable at the anchors (SW-M7).
 */
const prompt = loadPrompt('plan-prompt/animals-06-swine.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can house, feed, breed, wean and sell without reading JSON or a tool name.', async ({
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
      'gap: the opening farm has one layer flock; there is no swine barn, sow calendar or weaning surface, and the readouts print tool names; SW-M4 (Medium): the documented 7 kg wean weight is really a 2.45 kg floor (35%), and SW-M1 (Medium) stamps up to 8 sows on every purchase',
    );
    await expect(office.getByRole('tab', { name: 'Nursery' })).toBeVisible({
      timeout: 2_000,
    });
    const { sessionId } = await createSession(page.request, { seed: '7' });
    try {
      const over = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'swine', head: 101 } },
      ]);
      expect(over.ok, 'the swine cap is 100 head').toBe(false);
      expect(over.code).toBe('HOUSING_CAP_EXCEEDED');
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Buying, breeding and selling have previews and confirmations.', async ({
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
      'gap: only the shared action dialog is proven; no swine buying, breeding or selling dialog exists on the herd page; SW-M6 (Medium): a sow cannot re-breed at the 160-day interval because the 240-day age floor reads a clock reset at farrowing; SW-M1: a finisher purchase still looks like a breeding herd',
    );
    await expect(
      page.getByRole('dialog', { name: /Breed sow/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Farrowing and sale results land in the journal/inbox and are inspectable.', async ({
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
      'gap: no farrowing event or pork sale exists on the opening flock, so neither result can be inspected; stage-06: the 114-day gestation adds a 10-piglet litter to the aggregate herd and resets its age clock',
    );
    await expect(
      office.getByRole('region', { name: 'Farrowing card' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The four ration components are shown as required, and a missing one is unmissable.', async ({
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
      'gap: the four-part ration is one text line, "Missing: soy-meal", under a generic progress bar, not four required slots - component entry is hidden in "More arguments" although the feed tool takes a components list; stage-03: the four required components are cattle-grain, soy-meal, fodder-roots and mineral-mix (silage is one substitute), and an incomplete card costs 0.45 output; SW-M3 (Medium): the named mycotoxin hazard table never matches a catalog product id',
    );
    await expect(
      office.getByRole('region', { name: 'Four-slot recipe' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/soy-meal/i).first()).toBeVisible();
    await expect(office.getByText(/fodder-roots/i).first()).toBeVisible();
  });

  test('The sow age/BCS gate and 114-day gestation are visible on the sow rows.', async ({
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
      'gap: no sow rows or 160-day calendar exist - the interval gate is only a REBREEDING_TOO_SOON rejection, and LitterPanel admits it has no sow calendar; SW-M6 (Medium): the age clock resets at farrowing, so the 240-day floor overrides the 5-day wait and the 160-day target',
    );
    await expect(office.getByRole('region', { name: 'Sow rows' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A standstill/trace-back lock shows its radius and countdown and blocks sales.', async ({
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
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the standstill banner carries days but no radius - the engine computes standstillRadiusMiles and the observation publishes only daysRemaining and quarantined - and there is no trace-back lock surface; SW-H1 (High): a paid 8,000c vet visit clears the whole ASF/PRRS record, ending the 30-day lock, 3-mile radius and quarantine; SW-M5 (Medium): the radius fails open for a second swine herd',
    );
    await expect(
      office.getByRole('region', { name: 'Standstill banner' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Heat, water and ventilation problems surface before mortality.', async ({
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
      'gap: ventilation is a create-housing text field and a microclimate argument - there is no fan control, airflow readout or barn temperature on the herd page; stage-04: airflow (0-24 h) and water availability are persisted levers worth up to +0.12 and -0.1 intake, density deepens heat, and humidity compounds at 55/70/80%; SW-L3/L4 (Low): no swine heat alert and no ventilation-check chore',
    );
    await expect(
      office.getByRole('region', { name: 'Ventilation watch' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Withdrawal blocks sales with the days remaining.', async ({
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
      'gap: the blocked herd hides its sale actions, and no Sell button carries the days remaining on its face; stage-05: treatments and withdrawal gate every live outlet through one helper',
    );
    await expect(
      office.getByRole('button', { name: /^Sell .*day\(s\) remaining/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Pork and piglet sales show distinct grades and prices.', async ({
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
      'gap: the sell tab has one empty cull quote block and no pork or piglet grade table; stage-08: pork settles at 75c/lb and piglets at 5,000c/head, with a state-derived carcass grade; SW-M7 (Medium): at 30,000c purchase a 140 kg hog is worth only ~23,149c before feed',
    );
    await expect(
      office.getByRole('region', { name: 'Pork and piglet quotes' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Manure is visible and usable and the mass balance is not double-counted.', async ({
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
      'gap: no herd-manure holding row exists, and the desk publishes no mass-balance reconciliation against the herd mass strip; stage-10: the engine accrues 1.5 kg/head/day and the storage mass-conservation invariant already reconciles filled/applied/hauled/windrow',
    );
    await expect(
      office.getByRole('region', { name: 'Mass balance' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A second farrow-to-finish cycle is possible.', async ({ page }) => {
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
      'gap: there is no farrow-to-finish cycle on the opening flock, so a second cycle is not offered; SW-M6 (Medium): the post-farrowing age reset delays the next litter beyond the published 160-day interval',
    );
    await expect(
      office.getByRole('button', { name: /Start the next cycle/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Every number (head, kg, water litres, days) is bounded, unit-labelled and defaulted; the pork grade quote is marked estimate until settlement.', async ({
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
      'gap: the generic action form shows no bounded head/kg/water/day controls and no pork quote marked estimate until settlement; stage-01: head is 0-100 with at most 8 sows at 30,000c/head and 8 L water/head/day; SW-M7: the pork quote is economically negative for buy-to-finish',
    );
    await unitsOnNumbers(page);
    await expect(action.getByText(/estimate until settlement/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The ration and sale dialogs show current state (4/4 chip, cash before -> after) next to the choice before commitment.', async ({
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
      'gap: no ration dialog shows a 4/4 chip and no sale dialog shows cash before -> after beside the choice; stage-03: incompleteness is scored at Night from the persisted component list, so a 4/4 chip would be honest state',
    );
    await expect(
      office.getByRole('region', { name: 'Ration completeness chip' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Farrowing, weaning and sale end on an in-dialog receipt and post to the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the generic receipt carries no farrowing, weaning or pork-sale settlement line and no litter reference; stage-06: a farrow adds a 10-piglet litter and stamps lastFarrowing, so the receipt has real numbers to show',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Farrowing receipt' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The standstill and trace-back lock are persistent text banners with radius and countdown on every swine screen, never a toast.', async ({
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
      'gap: the banner has days but no radius and no trace-back lock state, and it is not shown on every swine screen; SW-H1 (High): the lock can be ended early by a vet visit, so a persistent banner could disappear before day 30; SW-M5: a second swine herd is not blocked',
    );
    await expect(
      office.getByRole('region', { name: 'Biosecurity banner' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if a missing ration component stopped being marked missing or if the sale unlocked under standstill.', async ({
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
      'gap: no component slot can be marked missing and no standstill exists to keep the sale locked; SW-M3 (Medium): the missing-component penalty is live (0.45 output) but the mycotoxin hazard table never matches a real lot; SW-H1 (High): the standstill lock is not tamper-proof against a vet visit',
    );
    await expect(
      office.getByRole('region', { name: 'Four-slot recipe' }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(office.getByText(/soy-meal/i).first()).toBeVisible();
    await expect(office.getByText(/fodder-roots/i).first()).toBeVisible();
  });
});
