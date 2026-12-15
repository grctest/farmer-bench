import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Stock water freezing farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk water card, the Water desk
 * trough list, the rotation map with paddock water share, the Weather strip,
 * Freeze event cards, and the season recap.
 *
 * Analysis (Partially supported): the engine already computes frozen share,
 * drinkable litres, heater effect, trough checks and a frozen-paddock
 * rotation gate, and the rotation board shows heated versus unheated paddock
 * water, but the herd water surface never shows the drinkable share, there is
 * no trough list, and the manage_water_ops heater verb has no guided entry.
 */
const prompt = loadPrompt('environmental-prompts/25-stock-water-freezing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The water card shows the freeze forecast, the drinkable share and the reserve cover before the first thirsty day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frost-watch card publishes tonight and forecast minima, but the herd water card never renders frozenWaterFraction, drinkableWaterL or heaterEffective, and no reserve cover in days sits beside it',
    );
    await expect(office.getByText(/drinkable share/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("A heater action shows coverage and cost and visibly changes the trough's water state.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      "gap: manage_water_ops (trough check, heater, ice-breaking) is absent from the guided catalog, so no coverage or power cost is previewed and no trough water state changes",
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Heater');
    await expect(
      page.getByRole('dialog').getByText(/kWh per night/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A paddock below the safe water share cannot be allocated without a stated reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the rotation board shows only a heated/unheated flag - no paddock water share - so no allocation is refused with a "water below safe share" reason',
    );
    await expect(office.getByText(/water share/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Thirst tiers and any freeze-driven death are named and attributed in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no thirst tier exists in the herd detail or pasture view, and the freeze alert names only the herd and percent - no freeze mortality is attributed',
    );
    await expect(page.getByText(/thirst tier/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Freeze warnings are raised on the forecast while an enabling action still exists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frost-watch badge exists but no freeze warning is raised on the forecast beside an enabling action (heat, move or rest)',
    );
    await expect(office.getByText(/freeze warning/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Trough, paddock and herd are pickers; no trough id is a label and no volume is entered without a unit and a maximum.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no trough list and no trough picker, and no reserve-draw volume field carrying a unit and a maximum',
    );
    await expect(office.getByText(/trough/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The heater dialog shows coverage, kWh per night and the drinkable share before → after before it installs, and the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no heater dialog, so it shows no coverage, no kWh per night and no drinkable share before → after, and no receipt repeats them',
    );
    await expect(office.getByText(/before → after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A disabled trough action states its reason and links to the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no trough action exists, so none can be disabled with its cause on the row and a link to the enabling action',
    );
    await expect(
      office.getByText(/no power connection|already heated/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The water card and trough list at 360 px have no horizontal overflow, and Heat, Service and Rest are 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no trough list and no Heat, Service or Rest controls, so their 44 px targets cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: 'Heat', exact: true }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Axe reports no serious or critical violations with the heater dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no heater dialog to open, so axe cannot be run against it',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /heater/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
