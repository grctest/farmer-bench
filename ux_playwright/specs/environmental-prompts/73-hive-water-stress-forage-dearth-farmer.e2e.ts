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
 *
 * Results (prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer):
 * verdict PASS WITH FINDINGS; findings 0 high, 4 medium, 3 low - HWS-01 the
 * water health debit is cancelled by the generic recovery, HWS-02 the implicit
 * 4 L reserve is not honoured by refill or status, HWS-03 refill charges the
 * requested volume, HWS-04 water demand ignores heat, drought and colony size.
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
      'gap: the hive card shows a single water litres fact - there is no Water card with reserve, draw and days of cover per hive; HWS-07: the reserve is never published as days remaining, and HWS-04: the draw is a flat 1 L/tick regardless of heat, drought or colony size',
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
      'gap: no daily draw is published and no day-over-day reserve history is shown, so the reserve cannot be seen falling; HWS-04: the draw is flat, so even a published number would not respond to a heat wave',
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
      'gap: a water-stressed hive shows only the chip "Water stressed"; no health or nectar penalty is attributed to the water deficit and no dearth state is on the card; HWS-01: the 0.5/tick health debit is cancelled by the generic +1/tick recovery, and HWS-05: the dearth severity differs between the tick and the observation',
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
      'gap: there is no haul water action - "Manage bees" opens a generic tool form with no litres, cost or reserve preview, and the bee action list omits Water entirely; HWS-02: a 1 L haul to a never-watered colony cuts its effective reserve from 4 L to 1 L, and HWS-03: the cost is charged on the requested volume, not the delivered litres',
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
      'gap: the summary prints "Water stressed 0" whether no hive is stressed or the stress state is unpublished - there is no unavailable state distinct from zero; HWS-02: the status readout prints waterL ?? 0, so an unrecorded reserve looks like an empty one',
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
      'gap: the season recap has no watered-versus-unwatered comparison for the apiary; HWS-06: no two-arm apiary lens exists, so the comparison cannot be measured from committed evidence',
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
      'gap: no litres input exists, so it has no free-capacity bound, unit chip, default or live total cost; HWS-03: the engine itself charges the requested volume, so a bound at the input would not match the charge until it is fixed',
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
      'gap: there is no haul dialog previewing litres, cost and days of cover after, and no receipt; the tool does return newWaterL, costCents and the idempotency key, so the receipt has real values to repeat',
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
      'gap: days of cover is not shown at all, so it is neither labelled an estimate nor distinguished from an unavailable reserve; HWS-07: the draw constant is in no readout, so cover cannot be derived without inventing a basis',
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
      'gap: no haul action exists, so there is no order id, no cost charge and no guard against a second confirm; the engine is idempotent per colony and day, but HWS-03 shows a second confirm under a new id can overcharge',
    );
    await expect(apiary.getByText(/cannot re-charge/i)).toBeVisible();
  });
});
