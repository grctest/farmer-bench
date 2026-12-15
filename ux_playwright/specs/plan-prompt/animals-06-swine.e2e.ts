import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice, openTray, runAction } from '../../support/flows.ts';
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
      'gap: the opening farm has one layer flock; there is no swine barn, sow calendar or weaning surface, and the readouts print tool names',
    );
    await expect(office.getByRole('tab', { name: 'Nursery' })).toBeVisible({
      timeout: 2_000,
    });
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
      'gap: only the shared action dialog is proven; no swine buying, breeding or selling dialog exists on the herd page',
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
      'gap: no farrowing event or pork sale exists on the opening flock, so neither result can be inspected',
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
      'gap: the four-part ration is one text line, "Missing: soy-meal", under a generic progress bar, not four required slots - component entry is hidden in "More arguments" although the feed tool takes a components list',
    );
    await expect(
      office.getByRole('region', { name: 'Four-slot recipe' }),
    ).toBeVisible({ timeout: 2_000 });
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
      'gap: no sow rows or 160-day calendar exist - the interval gate is only a REBREEDING_TOO_SOON rejection, and LitterPanel admits it has no sow calendar',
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
      'gap: the standstill banner carries days but no radius - the engine computes standstillRadiusMiles and the observation publishes only daysRemaining and quarantined - and there is no trace-back lock surface',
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
      'gap: ventilation is a create-housing text field and a microclimate argument - there is no fan control, airflow readout or barn temperature on the herd page',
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
      'gap: the blocked herd hides its sale actions, and no Sell button carries the days remaining on its face',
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
      'gap: the sell tab has one empty cull quote block and no pork or piglet grade table',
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
      'gap: no herd-manure holding row exists, and the desk publishes no mass-balance reconciliation against the herd mass strip',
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
      'gap: there is no farrow-to-finish cycle on the opening flock, so a second cycle is not offered',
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
      'gap: the generic action form shows no bounded head/kg/water/day controls and no pork quote marked estimate until settlement',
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
      'gap: no ration dialog shows a 4/4 chip and no sale dialog shows cash before -> after beside the choice',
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
      'gap: the generic receipt carries no farrowing, weaning or pork-sale settlement line and no litter reference',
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
      'gap: the banner has days but no radius and no trace-back lock state, and it is not shown on every swine screen',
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
      'gap: no component slot can be marked missing and no standstill exists to keep the sale locked',
    );
    await expect(
      office.getByRole('region', { name: 'Four-slot recipe' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
