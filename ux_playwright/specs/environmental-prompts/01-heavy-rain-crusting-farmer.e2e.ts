import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Heavy-rain crusting farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the crop desk field card (rain, soil
 * temperature, trafficability, emergence, population), a Crust event card
 * after a heavy-rain day, the replant dialog, and the harvest summary.
 *
 * Analysis (Partially supported): Partially supported - the Crop desk's Stand
 * & replant card already shows emerged plants against a target gauge, crust
 * loss and the engine's replant badge, and the planting form shows the
 * soil-temperature gate and a trafficability warning, but the crust loss is
 * never attributed to the rain day that caused it, the trigger has no
 * threshold line, reason or cost comparison, Keep does not exist, and Replant
 * is a hand-off to the generic plant form with no second-seed, labour, window
 * or expected-stand quote.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/heavy-rain-crusting-farmer):
 * stages 1 ready, 1 ready with caveats, 2 partial, 1 blocked, 1 broken,
 * 1 inconclusive; findings 2 high, 5 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/01-heavy-rain-crusting-farmer.md');

/** The Crop desk of the Farm office. */
async function cropDesk(page: Page) {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk', exact: true }),
  ).toBeVisible();
  return office;
}

/** The plant form opened from the stand card's Replant button. */
async function replantForm(page: Page) {
  const office = await cropDesk(page);
  const replant = office.getByRole('button', { name: 'Replant F-001' });
  await expect(replant, 'the stand row offers a Replant verb').toBeVisible();
  await replant.click();
  const form = page.getByRole('dialog', { name: 'Plant a crop' });
  await expect(form).toBeVisible();
  await expect(form.getByRole('button', { name: 'Review' })).toBeVisible();
  return { office, form };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card shows recent rain, soil temperature and trafficability before planting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }),
    ).toBeVisible();
    // The stress chips already carry the soil temperature read.
    await expect(office.getByText('Soil temp').first()).toBeVisible();
    test.fail(
      true,
      'gap: the field card shows soil temperature, but no recent-rain block (7-day band, last significant rain) and no trafficability reason for the planting decision; the observation publishes trafficable and soilTemperatureC but has no first-class field rain gauge, so an unplanted field has no crust-relevant rain history',
    );
    await expect(office.getByText(/7-day rain band/i).first()).toBeVisible();
    await expect(office.getByText(/last significant rain/i).first()).toBeVisible();
  });

  test('A heavy-rain day after planting visibly reduces the emerged stand.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Stand & replant')).toBeVisible();
    await expect(
      office.getByText(
        "Emergence, crust loss, and the engine's replant trigger.",
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the stand card shows only the current emerged count and crust-loss percentage - nothing names the rain day that caused the loss or keeps the stand before it; the crust loss never reaches the harvested population, so the thinned stand settles as if fully emerged (H-2)',
    );
    await expect(office.getByText(/emerged stand before/i)).toBeVisible();
    await expect(office.getByText(/after \d+ mm rain/i)).toBeVisible();
  });

  test('The replant trigger is visible with its reason when it fires.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByText(
        "Emergence, crust loss, and the engine's replant trigger.",
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the trigger is a "Replant recommended" badge with no threshold, target source, feasibility or cost comparison, and get_replant_advice has no guided chore; the stand flag also ignores current-day feasibility, so a late-season crust still advertises a replant (M-3)',
    );
    await expect(office.getByText(/replant floor/i)).toBeVisible();
    await expect(
      office.getByText(/replant window open until day \d+/i),
    ).toBeVisible();
  });

  test('Replanting previews second seed, labour and the new window.', async ({
    page,
  }) => {
    await startFarm(page);
    const { form } = await replantForm(page);
    await expect(
      form.getByRole('spinbutton', { name: 'Seed units' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Replant opens the generic plant form with only field_id prefilled; it quotes no second-seed cost, no machine or crew hours and no new planting window; the engine returns REPLANT_REQUIRED with a replantEconomics quote, but the replant flag is absent from the provider schema (H-1)',
    );
    await expect(form.getByText(/second seed/i)).toBeVisible();
    await expect(form.getByText(/machine hours|crew hours/i)).toBeVisible();
  });

  test('The crust loss is reconciled in the harvest summary, not silently dropped.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Field performance' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: lot-level crust fields settle, but the Field performance attribution never reads them - the harvest explain names stand quality, not crust, so the loss becomes an unexplained yield number; no reconciliation exists between emerged stand and settled population (H-2)',
    );
    await expect(office.getByText(/crust-attributed loss/i)).toBeVisible();
    await expect(office.getByText(/crust: .*emergence loss/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the crust card or the replant dialog; the field is named, not numbered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk identifies the field by its raw engine id (F-001) and there is no crust card or replant dialog that names it',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
    await expect(
      office.getByText(/North 40|Riverbend|Mill Field/).first(),
    ).toBeVisible();
  });

  test('The replant seed rate is bounded (seeds/ac, min-max-step) and defaulted from the original planting; every cost line carries its unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const { form } = await replantForm(page);
    const seedRate = form.getByRole('spinbutton', { name: 'Seed units' });
    await expect(seedRate, 'the seed rate control exists').toBeVisible();
    await expect(seedRate).toHaveAttribute('min', '0');
    await expect(seedRate).toHaveAttribute('step', '1');
    test.fail(
      true,
      'gap: seed_units is bounded only by min 0 and step 1 - no unit, no maximum and no default from the field\'s original planting rate - and there is no replant quote whose cost lines could carry labour or fuel units; the incident replant path also consumes a fixed REPLANT_SEED_UNITS of 100 kg instead of the booked rate (M-4)',
    );
    await expect(form.getByText(/seeds\/ac/i)).toBeVisible();
    await expect(form.getByText(/defaulted to .*original/i)).toBeVisible();
  });

  test('The replant dialog shows seed, labour, fuel, window and expected stand before Confirm, and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const { form } = await replantForm(page);
    await expect(form.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no replant dialog - the generic plant form quotes none of seed, labour, fuel, window or expected stand, and its receipt is the generic settlement ticket; the engine already computes replantEconomics (remaining GDD, expected yield, surviving stand fraction, replant cost) but the replant flag is not exposed (H-1)',
    );
    for (const line of [
      /seed cost/i,
      /labour/i,
      /fuel/i,
      /window/i,
      /expected stand/i,
    ]) {
      await expect(form.getByText(line).first()).toBeVisible();
    }
  });

  test('A disabled Replant states its reason in text; Escape closes the dialog and focus returns to the crust card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    const replant = office.getByRole('button', { name: 'Replant F-001' });
    await expect(replant).toBeVisible();
    test.fail(
      true,
      'gap: Replant renders on every stand row regardless of the verdict, is never disabled with a written reason, and there is no crust card to return focus to; the stand trigger ignores the current day, so the button cannot state that the replant window has closed (M-3)',
    );
    await replant.click();
    const form = page.getByRole('dialog', { name: 'Plant a crop' });
    await page.keyboard.press('Escape');
    await expect(form).toBeHidden();
    await expect(replant).toBeFocused();
    await expect(
      office.getByRole('button', { name: /^Replant/ }),
    ).toBeDisabled();
    await expect(office.getByText(/still .* - reopen est\./i)).toBeVisible();
  });

  test('A test names the behaviour: a heavy-rain day lowers the emerged stand, and the harvest summary still reconciles the crust loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: the crust scenario cannot be driven from the UI, the stand card never shows before/after emergence, and the harvest summary has no crust reconciliation; the crust loss is applied to emerged-plants telemetry but never to populationFactor, so the harvested stand does not reflect it (H-2)',
    );
    await expect(office.getByText(/emerged stand before/i)).toBeVisible();
    await expect(office.getByText(/crust-attributed loss/i)).toBeVisible();
  });
});
