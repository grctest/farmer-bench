import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Flowering-heat shatter farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crop desk "Flowering watch" card, the
 * anthesis marker on the stage ladder, the heat/shatter alert cards, the
 * planting preview's anthesis date, and the harvest summary.
 *
 * Analysis (Partially supported): Partially supported. The engine knows an
 * anthesis estimate, hot flowering days and a shatter loss, and one
 * high-severity alert reaches the journal, but there is no flowering watch, no
 * two-loss breakdown and no harvest reconciliation.
 */
const prompt = loadPrompt('environmental-prompts/12-flowering-heat-shatter-farmer.md');

/** The Crop desk of the Farm office. */
async function cropDesk(page: Page) {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The anthesis estimate is shown as a range labeled as an estimate, never as a single certain date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: predictedFloweringDay is published but unread, and even the engine value is a single day - there is no anthesis range or "(estimated)" label anywhere',
    );
    await expect(office.getByText(/anthesis/i).first()).toBeVisible();
    await expect(office.getByText(/\(estimated\)/).first()).toBeVisible();
  });

  test('Heat at flowering and late-dryness shatter appear as separate losses with separate causes and remedies.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Loss explanations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: one alert says "heat/shatter yield loss applies" and the two are never separated into their own cards with distinct causes and remedies',
    );
    await expect(office.getByText('Heat at flowering').first()).toBeVisible();
    await expect(office.getByText('Shatter').first()).toBeVisible();
  });

  test('The harvest summary attributes each loss to its event and reconciles against final bushels and grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field performance' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest summary is a lot table plus alert text - it never says which bushels the heat took and which the shatter took',
    );
    await expect(office.getByText(/heat-attributed loss/i)).toBeVisible();
    await expect(office.getByText(/shatter-attributed loss/i)).toBeVisible();
  });

  test('Irrigation and harvest priority show cost and expected effect before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the irrigation wizard previews volume, energy and cost but no heat-exposure effect, and the harvest action has no shatter-saved versus unfilled-grain trade-off',
    );
    await expect(office.getByText(/expected effect/i).first()).toBeVisible();
  });

  test('Forecast heat is presented with uncertainty, and an unavailable stage projection shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 7-day outlook is generic, not aligned to anthesis, and has no heat band per day; no stage projection exists to be unavailable',
    );
    await expect(office.getByText(/stage projection unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the flowering card, harvest summary or sale ticket; fields, machines and lots are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk identifies the field by its raw engine id F-001, and there is no flowering card to name it differently',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Anthesis is a labelled range, temperatures °C, losses percent and bushels, and every estimate is visually distinct from settled values.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no anthesis range, no heat or shatter loss in percent or bushels, and no estimate styling to distinguish from settled values',
    );
    await expect(office.getByText(/\(estimated\)/).first()).toBeVisible();
    await expect(office.getByText(/\d+ bu/).first()).toBeVisible();
  });

  test('Irrigation and harvest priority show cost and expected effect before Confirm, and each ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: no irrigation or harvest-priority action previews a cost beside a heat or shatter effect, and neither has a receipt for it',
    );
    await expect(page.getByText(/harvest now: \d+% of yield/i)).toBeVisible();
  });

  test('A disabled action states its reason, and Escape closes each dialog back to the card.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: the irrigate and harvest dialogs carry no disabled-with-reason state tied to the flowering card, and there is no flowering card to return to',
    );
    await expect(page.getByText(/no water left - next allocation day/i)).toBeVisible();
  });

  test('A test names the behaviour: a hot day at flowering posts grain-set loss and late dryness posts shatter, each attributed separately at harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: no heat-at-flowering or shatter loss is posted anywhere, and the harvest summary has no per-event attribution',
    );
    await expect(office.getByText(/grain-set loss/i).first()).toBeVisible();
    await expect(office.getByText(/shatter-attributed loss/i)).toBeVisible();
  });
});
