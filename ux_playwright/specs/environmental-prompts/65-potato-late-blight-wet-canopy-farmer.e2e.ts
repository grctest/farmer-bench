import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Potato late-blight wet-canopy farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Pest desk's Blight card on the potato
 * field, the weather strip's wet-canopy marker, the spray suggestion card
 * inside its fungicide window, and the harvest summary's quality line.
 *
 * Analysis (Partially supported): Partially supported. The engine computes a
 * weather-and-rotation blight pressure, uses it at harvest for grade and
 * value, and publishes a fungicide-window alert, while the Pest desk offers
 * generic scouting, spraying and resistance history - but the blight pressure
 * itself never reaches a player surface, and no dialog says whether a spray
 * lowers it or merely protects.
 */
const prompt = loadPrompt('environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field readout shows wet-canopy days, prior-potato history and blight pressure before any treatment decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Blight card - no wet-canopy day counter, no prior-potato history and no blight pressure band on the Pest desk',
    );
    await expect(office.getByText(/wet[- ]canopy/i).first()).toBeVisible();
  });

  test('Pressure is described as a weather-driven estimate with its inputs, and a scout record is offered as the in-game check.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no blight pressure readout exists to label as an estimate; scouting is a generic pest-record list with no pressure check offered',
    );
    await expect(office.getByText(/weather-driven estimate/i)).toBeVisible();
  });

  test('The spray dialog states honestly whether the pass lowers the stored pressure or only protects, and the persisted value is shown afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop protection' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the spray form has no effect line distinguishing "lowers pressure" from "protects only", and no persisted pressure is shown after the pass',
    );
    await expect(office.getByText(/protects only/i)).toBeVisible();
  });

  test('The harvest summary and the sale ticket attribute the blight quality effect once, with the grade and price reconciled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    await expect(office.getByText('Loss explanations')).toBeVisible();
    test.fail(
      true,
      'gap: the crop and market desks show no blight-attributed quality line, so the grade and price cannot be reconciled against it; the cure forecast is published and never rendered',
    );
    await expect(office.getByText(/blight quality/i)).toBeVisible();
  });

  test('A back-to-back potato planting warns with the rotation reason before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the planting dialog has no rotation warning - a back-to-back potato planting is not identified with a reason before confirm',
    );
    await expect(office.getByText(/back-to-back potato/i)).toBeVisible();
  });

  test('No raw tool name, JSON, product id or mode-of-action code appears on the spray surface; the field and product are pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop protection' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray surface with labelled field and product pickers; records print raw ids and the product is chosen in a generic tool form',
    );
    await expect(
      office.getByRole('combobox', { name: /product/i }),
    ).toBeVisible();
  });

  test('The spray rate is bounded to the label, unit-labelled and defaulted to the label rate, with the reason written at the input when it clamps.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop protection' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray rate input is surfaced with the label bounds, a unit chip, a label-rate default or a clamp reason - the action rate field has min 0 and no maximum',
    );
    await expect(office.getByText(/label rate/i)).toBeVisible();
  });

  test('The preview shows cost, window position and the honest effect line before Confirm, and the receipt repeats the persisted pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray preview names the cost, the window position or the effect line, and no receipt repeats the persisted pressure',
    );
    await expect(
      office.getByText(/does not lower the stored pressure/i),
    ).toBeVisible();
  });

  test('The pressure band is labelled an estimate with its inputs everywhere it is shown; a missing readout is not shown as zero pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Resistance history' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pressure band is shown at all; the pest details fall back to an em dash for an unpublished pressure instead of an unavailable state',
    );
    await expect(
      office.getByText(/pressure .*estimate|estimate .*pressure/i),
    ).toBeVisible();
  });

  test('At 360 px the card and dialog do not overflow horizontally, targets are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no blight spray dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /spray/i })).toBeVisible();
  });

  test('A test names the behaviour: the spray dialog distinguishes "lowers" from "protects" and the persisted pressure matches the receipt line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray dialog distinguishes "lowers" from "protects", and no receipt carries a persisted pressure to match',
    );
    await expect(office.getByText(/lowers pressure/i)).toBeVisible();
  });
});
