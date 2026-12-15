import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Hive-water-stress forage-dearth farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk Water card, the hive water
 * gauge, the dearth badge and the haul water dialog. Journal alerts at 3 days
 * of cover and when stress begins.
 *
 * Analysis (Partially supported): Partially supported. The engine drains a
 * colony's water reserve each tick, imposes real health and nectar penalties
 * when it runs dry, prices a haul at 2 cents a litre under an idempotency key,
 * and raises a water alert; the Apiary desk shows the litre count and a stress
 * chip, but there is no draw, no days of cover, no dearth badge, and the haul
 * verb is missing from the bee action form entirely.
 */
const prompt = loadPrompt('environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The water card shows reserve, draw and days of cover per hive.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(
      apiary.getByRole('heading', { name: 'Apiary desk' }),
    ).toBeVisible();
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: the hive card shows a single water litres fact - there is no Water card with reserve, draw and days of cover per hive',
    );
    await expect(apiary.getByText(/days of cover/i).first()).toBeVisible();
  });

  test('The reserve falls with the draw each day.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(
      apiary.getByText('No hives yet. Place a hive near bloom to start a forage record.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no daily draw is published and no day-over-day reserve history is shown, so the reserve cannot be seen falling',
    );
    await expect(apiary.getByText(/daily draw/i)).toBeVisible();
  });

  test('A dry colony in dearth shows health and nectar penalties.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await apiary.getByRole('tab', { name: 'Bloom' }).click();
    await expect(
      apiary.getByText('No bloom calendar is published yet.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a water-stressed hive shows only the chip "Water stressed"; no health or nectar penalty is attributed to the water deficit and no dearth state is on the card',
    );
    await expect(apiary.getByText(/nectar x0\.5|nectar penalty/i)).toBeVisible();
  });

  test('The haul action restores the reserve once, charges its cost, and can be repeated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText(/No hives yet|Manage bees/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no haul water action - "Manage bees" opens a generic tool form with no litres, cost or reserve preview, and the bee action list omits Water entirely',
    );
    await expect(
      apiary.getByRole('button', { name: /haul water/i }),
    ).toBeVisible();
  });

  test('Water stress is shown where published and honestly unavailable where not.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: the summary prints "Water stressed 0" whether no hive is stressed or the stress state is unpublished - there is no unavailable state distinct from zero',
    );
    await expect(
      apiary.getByText(/water stress unavailable|stress not published/i),
    ).toBeVisible();
  });

  test('The season summary compares watered and unwatered outcomes.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no watered-versus-unwatered comparison for the apiary',
    );
    await expect(recap.getByText(/unwatered/i)).toBeVisible();
  });

  test('No raw tool name, JSON or hive id appears on the Water card or haul dialog; the hive is a picker showing colony state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: no water card or haul dialog exists, and hive cards print the raw colony id in mono rather than a picker with colony state',
    );
    await expect(apiary.getByRole('combobox', { name: /hive/i })).toBeVisible();
  });

  test('Litres are bounded by the free capacity, unit-labelled and defaulted; the total cost updates as the value changes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: no litres input exists, so it has no free-capacity bound, unit chip, default or live total cost',
    );
    await expect(apiary.getByLabel(/litres/i)).toBeVisible();
  });

  test('The haul dialog shows litres, cost and days of cover after before Confirm, and the receipt repeats them afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no haul dialog previewing litres, cost and days of cover after, and no receipt',
    );
    await expect(apiary.getByText(/days of cover after/i)).toBeVisible();
  });

  test('Days of cover is labelled an estimate; "empty" and "unavailable" are distinct states, not both rendered as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: days of cover is not shown at all, so it is neither labelled an estimate nor distinguished from an unavailable reserve',
    );
    await expect(
      apiary.getByText(/days of cover .*estimate|estimate.*days of cover/i),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the haul dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Apiary desk' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no haul water dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(
      page.getByRole('dialog', { name: /haul water/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: one haul restores the reserve once, charges its cost, and a second accidental confirm cannot re-charge under a new id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const apiary = office.getByRole('region', { name: 'Apiary desk' });
    await expect(apiary.getByText('Water stressed').first()).toBeVisible();
    test.fail(
      true,
      'gap: no haul action exists, so there is no order id, no cost charge and no guard against a second confirm',
    );
    await expect(apiary.getByText(/cannot re-charge/i)).toBeVisible();
  });
});
