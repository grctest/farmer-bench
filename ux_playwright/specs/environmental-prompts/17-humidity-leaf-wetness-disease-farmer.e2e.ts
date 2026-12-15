import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, runAction } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Humidity, leaf wetness and disease - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the crop desk field card (humidity, rain,
 * leaf-wetness hours, pressure band), the canopy card, the scout report, the
 * treatment dialog, the greenhouse climate card and journal alerts.
 *
 * Analysis (Partially supported): the Pest desk has a real pressure-versus-
 * threshold meter, scouting and treatment compare, and the greenhouse card
 * shows humidity with a disease factor, but humidity is absent from the Guided
 * weather surface, leaf-wetness hours and infection pressure are projected and
 * unread, and there is no canopy card, pressure band or rainfast treatment
 * preview.
 */
const prompt = loadPrompt('environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card shows humidity, rain and leaf-wetness hours as engine values, not a constant or a neutral default.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const field = office
      .getByRole('region', { name: /Field environment for/ })
      .first();
    await expect(field).toBeVisible();
    // The field card already publishes rain exposure as an engine value.
    await expect(field).toContainText(/rain/i);
    test.fail(
      true,
      'gap: leafWetnessHours and infectionPressure are projected and unread by the frontend, and relativeHumidityPct is missing from the Guided weather strip even though the payload carries it - so the field card shows no humidity and no wetness hours',
    );
    await expect(field, 'the humidity reading is missing').toContainText(
      /humidity/i,
      { timeout: 2_000 },
    );
    await expect(field, 'the leaf-wetness hours are missing').toContainText(
      /leaf.wetness/i,
      { timeout: 2_000 },
    );
  });

  test('Infection pressure is a labelled estimate with its driver, and scouting is the confirmation path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop protection' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Pest desk meter is a single record\'s pressure against its threshold, not a stand-wide infection-pressure estimate with a driver sentence; infectionPressure is published by the engine but no frontend module reads it, and no scout confirmation is offered from a band',
    );
    await expect(
      office.getByText(/infection pressure/i).first(),
    ).toBeVisible({ timeout: 2_000 });
    await expect(
      office.getByRole('progressbar', { name: /infection pressure/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A spray previews cost, rainfast interval and expected pressure reduction before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Spray');
    const spray = page.locator('button[data-game-action="spray"]');
    test.fail(
      true,
      'gap: the spray dialog is the generic action dialog - it previews engine dry-run output but no rainfast interval and no expected pressure reduction, because infection pressure is not modelled on the surface and action-fields.ts has no rainfast or re-entry line',
    );
    await expect(spray).toBeVisible();
    await spray.click({ timeout: 5_000 }).catch(() => undefined);
    const action = page.getByRole('dialog');
    await expect(
      action.getByText(/rainfast/i),
      'the preview should name the rainfast interval',
    ).toBeVisible({ timeout: 2_000 });
    await expect(
      action.getByText(/expected pressure reduction|pressure reduction/i),
      'the preview should state the expected pressure reduction',
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The greenhouse shows its own humidity-driven disease factor and air levers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: GreenhouseBoard exists but renders only when a covered crop does, and its air levers depend on a greenhouse action in the session list; there is no dedicated air panel previewing a humidity change',
    );
    await expect(
      office.getByRole('region', { name: /greenhouse climate/i }),
    ).toBeVisible({ timeout: 2_000 });
    await expect(
      office.getByRole('button', { name: /vent|heat/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Disease-attributed quality and yield loss appear in the harvest summary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: attribution accepts disease records in the engine, but the Crop desk summary lists lots and alert text only - no harvest summary attributes quality or yield loss to disease',
    );
    await expect(office.getByText(/disease.attributed/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Any value the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const field = office
      .getByRole('region', { name: /Field environment for/ })
      .first();
    await expect(field).toBeVisible();
    test.fail(
      true,
      'gap: wetness has no published field at all, so no unavailable state can render - the shared NotPublished component is used for other values but never for humidity, wetness or pressure',
    );
    // "not reported" must render distinctly from a measured 0 hours.
    await expect(
      office.getByText(/wetness.*not reported|humidity.*not (reported|published)/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A scout or spray ends in an in-dialog receipt with the field, wetness hours, the pressure band before -> after and the cost posted.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt reports the tool result - it names no field, no wetness hours, no pressure band before -> after and no posted spray cost',
    );
    expect(receipt, 'the receipt should repeat the wetness hours').toMatch(
      /wetness hours/i,
    );
    expect(receipt, 'the receipt should keep the band before -> after').toMatch(
      /before\s*(->|→)\s*after/i,
    );
  });

  test('The treatment dialog preselects the field, derives acres read-only, and uses a product picker with label rate and rainfast interval plus a bounded rate stepper.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Spray');
    const spray = page.locator('button[data-game-action="spray"]');
    await expect(spray).toBeVisible();
    test.fail(
      true,
      'gap: the spray dialog is the generic action dialog - no field is preselected with its band, acres are typed rather than derived read-only, and there is no product picker with label rate or rainfast interval and no bounded rate stepper',
    );
    await spray.click({ timeout: 5_000 }).catch(() => undefined);
    const action = page.getByRole('dialog');
    await expect(
      action.getByText(/rainfast interval/i),
    ).toBeVisible({ timeout: 2_000 });
    await expect(action.getByText(/label rate/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An unavailable scout is a disabled option grouped with its reason, and the default skips it.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Scout');
    test.fail(
      true,
      'gap: the scout action has no scout picker, so a busy scout is neither listed grouped with "busy until tomorrow" nor skipped by default',
    );
    await page
      .getByRole('button', { name: /scout/i })
      .first()
      .click({ timeout: 5_000 })
      .catch(() => undefined);
    await expect(
      page.getByRole('dialog').getByText(/busy until|no scout is free/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Missing wetness hours read "not reported", distinct from 0 hours.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no wetness-hours value renders at all - the field card has no wetness field, so "not reported" cannot be distinguished from 0 hours and no last-measured day is kept',
    );
    await expect(
      office.getByText(/wetness hours not reported/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The treatment dialog at 360 px has no horizontal overflow, is axe serious/critical clean, and the pressure band is announced as its level word plus value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no treatment dialog and no pressure band exist; the band has no accessible name of its level word plus value ("moderate, 62")',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /pressure band/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: a spray inside the rainfast interval warns and offers the next label window before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Spray');
    const spray = page.locator('button[data-game-action="spray"]');
    test.fail(
      true,
      'gap: no spray form knows the rainfast interval, so it never warns about rain inside it nor offers the next label window before commit',
    );
    await expect(spray).toBeVisible();
    await spray.click({ timeout: 5_000 }).catch(() => undefined);
    await expect(
      page.getByRole('dialog').getByText(/next label window/i),
    ).toBeVisible({ timeout: 2_000 });
  });
});
