import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Soil-texture water physics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field desk with a Soil water tab - a
 * texture card, a water band gauge, an Infiltration event card, a Stress onset
 * card, and an irrigation suggestion chip; the Water desk irrigation planner;
 * and the season recap's water balance panel.
 *
 * Analysis (Partially supported): Partially supported. The texture badge, the
 * capacity band and an irrigation preview with volume, energy and cost already
 * exist; the infiltration split, the stress-onset line, a right-aware refill
 * default and the recap water balance do not, so the player cannot yet see the
 * soil as a sponge.
 */
const prompt = loadPrompt('environmental-prompts/07-soil-texture-water-physics-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

/** The Water desk of the Farm office. */
async function waterDesk(page: Page) {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Water desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each field shows its texture and the water properties derived from it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    await expect(
      office.getByText(/Field capacity \d+ mm · wilting point \d+ mm/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the texture and capacity/wilting point show, but infiltration is parsed and dropped at render and hydraulic conductivity is never read - no mm/h rate appears',
    );
    await expect(office.getByText(/infiltration/i).first()).toBeVisible();
    await expect(office.getByText(/conductivity/i).first()).toBeVisible();
  });

  test("A rain event shows infiltrated and runoff mm at the texture's rate.", async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no rain-event history reaches the client and no surface splits a storm into infiltrated and runoff mm at the texture rate (the engine computes both per event)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/infiltrated \d+ mm/i).first()).toBeVisible();
    await expect(office.getByText(/ran off/i).first()).toBeVisible();
  });

  test('The water band marks the stress onset line and the crossing day is attributed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    test.fail(
      true,
      'gap: the water band is a plain progress element with min and target only - no stress marker, no crossing day, no stage or yield attribution',
    );
    await expect(office.getByText(/stress/i).first()).toBeVisible();
    await expect(office.getByText(/crossed .*stress line|stress onset day/i)).toBeVisible();
  });

  test('Irrigation previews volume, cost, right and the expected band change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText(/Irrigation/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the irrigation preview names volume, energy and cost, but the water right appears only in ML and the expected band change is never previewed',
    );
    await expect(office.getByText(/band \d+% -> \d+% \(est\.\)/i)).toBeVisible();
  });

  test("The texture's yield effect is reconciled at harvest, not only described.", async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the recap reports rain, regime and irrigation settlement only - no ET, drainage, ending band or yield link reconciles the texture effect',
    );
    await expect(recap.getByText(/yield link|ending deficit/i).first()).toBeVisible();
  });

  test('Any property, band or rate the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The board is honest about what it does not carry.
    await expect(
      office.getByText(/Drainage retention not reported\.|Drainage retained/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: conductivity is never read, infiltration is dropped, and there is no dedicated empty state for a field with no water events',
    );
    await expect(office.getByText(/conductivity not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the texture card or irrigation planner; fields are named with their texture.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001, and there is no texture card or irrigation planner that names it with its texture',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Every water figure is mm or mm/h with a unit, the volume is bounded by the water right, and the default refills toward field capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Field capacity \d+ mm/)).toBeVisible();
    test.fail(
      true,
      'gap: no mm/h rate is rendered, the irrigation depth is a fixed 12 mm default on a 0-100 slider that is not capped by the water right, and it does not default to the gap to field capacity',
    );
    await expect(office.getByText(/mm\/h/).first()).toBeVisible();
    await expect(office.getByText(/at field capacity|refill to/i).first()).toBeVisible();
  });

  test('The planner previews mm, cost, right and band before Confirm, and the receipt repeats them after.', async ({
    page,
  }) => {
    await startFarm(page);
    await waterDesk(page);
    test.fail(
      true,
      'gap: the irrigation preview omits the right remaining in mm and the expected band, so the receipt cannot repeat them either',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/right .*mm left/i).first()).toBeVisible();
    await expect(office.getByText(/band .*->.*est\./i).first()).toBeVisible();
  });

  test('The stress line is text plus marker, and an unpublished property says so instead of showing zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByText(/Drainage retention not reported\.|Drainage retained/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no stress marker with a text label, and a missing conductivity or infiltration is simply absent rather than stated',
    );
    await expect(office.getByText(/stress onset at \d+ percent/i)).toBeVisible();
    await expect(office.getByText(/conductivity not published/i)).toBeVisible();
  });

  test('A test names the behaviour: the same storm splits differently on two textures and the band follows infiltration, not rainfall.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: one texture is farmed, no event split is shown, and the band cannot be shown following infiltration rather than rainfall',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/ran off/i).first()).toBeVisible();
    await expect(office.getByText(/band follows infiltration/i)).toBeVisible();
  });
});
