import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Summer heat-spike farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip "Heat spike" chip, the
 * three-front panel (crops, livestock, crew), the mitigation dialogs, and the
 * season recap.
 *
 * Analysis (Partially supported): Partially supported - the Weather strip now
 * carries a heat-spike chip with the probability and the uplift band, and the
 * herd already publishes a heat index and a danger flag, but the chip has no
 * unit or estimate label, nothing marks or attributes a spike day, the
 * flowering-crop hot days are published and unread, the crew has no heat
 * surface at all, and the recap makes no spike claim.
 */
const prompt = loadPrompt('environmental-prompts/79-summer-heat-spike-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The heat spike outlook shows a probability and an uplift band labeled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    const chip = strip.getByText(/heat spike \d+%/);
    await expect(chip).toBeVisible();
    await expect(chip).toContainText(/\+5-9°C/);
    test.fail(
      true,
      'gap: the chip prints a bare percentage and +min-max °C with no estimate label, and the probability is never written in words - the engine draws 5% per eligible day, not per season',
    );
    await expect(chip).toContainText(/estimate/);
    await expect(chip).toContainText(/each day/);
  });

  test('The spike day report shows the realized maximum and minimum and the losses attributed on each front.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    // The outlook already prints today's rounded max/min per day.
    await expect(strip.getByText(/\d+°\/\d+°/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the strip shows rounded max/min per day but there is no spike-day report and no loss attributed to the crop, herd or crew front; the applied uplift is never published',
    );
    await expect(strip.getByText(/Maximum \d+ °C \(\+\d+\)/)).toBeVisible();
    await expect(strip.getByText(/herd intake/i)).toBeVisible();
  });

  test('Crop, livestock and crew each have a visible mitigation with cost and estimated relief.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: there is no three-front panel and no mitigation verb for the crop, livestock or crew front; the crew heat band is not published anywhere',
    );
    await expect(
      page.getByRole('region', { name: 'Three-front panel' }),
    ).toBeVisible();
    await expect(strip.getByText(/estimated relief/i)).toBeVisible();
  });

  test('The recap never claims a spike-versus-no-spike difference the engine did not run.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('region', { name: 'Weather and environment' }),
    ).toBeVisible();
    // Today the recap is silent about the spike, so it overclaims nothing.
    await expect(recap.getByText(/heat spike/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the recap is silent about the heat spike, so it overclaims nothing, but the honest "no counterfactual seed was run" note is missing from the slot where a difference would be claimed',
    );
    await expect(
      recap.getByText(/No counterfactual seed was run/i),
    ).toBeVisible();
  });

  test('Each mitigation ends in a receipt with the cost posted, the band after and the residual risk; "Do another" keeps the same front selected.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: no mitigation can be bought, so there is no receipt with a posted cost, the band after or residual risk, and no front kept selected',
    );
    await expect(strip.getByText(/residual risk/i)).toBeVisible();
  });

  test('The mitigation dialog shows cost, estimated relief and residual risk against the current probability band before the action can be confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: no mitigation dialog exists with cost, estimated relief and residual risk against the probability band',
    );
    await expect(strip.getByText(/estimated relief/i)).toBeVisible();
  });

  test('Field, herd and crew are pickers with readable labels; water and hours are bounded, unit-labelled and defaulted, and no raw id is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: no front panel or pickers exist, so field, herd and crew cannot be chosen and water and hours have no bounded, unit-labelled inputs',
    );
    await expect(page.getByRole('combobox', { name: /herd/i })).toBeVisible();
  });

  test('A mitigation the farm cannot afford stays visible with its reason on the face, never a silently disabled button.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    test.fail(
      true,
      'gap: there are no mitigation buttons, so an unaffordable one cannot stay visible with its cost and cash on the face',
    );
    await expect(strip.getByText(/costs \$\d+, cash is \$\d+/i)).toBeVisible();
  });

  test('The three-front panel at 360 px has no horizontal overflow, the mitigation dialog is axe serious/critical clean, and Escape closes it with focus returned to the front card.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    await noOverflow360(page);
    await axeClean(page);
    test.fail(
      true,
      'gap: there is no three-front panel or mitigation dialog, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    await expect(
      page.getByRole('region', { name: 'Three-front panel' }),
    ).toBeVisible();
  });
});
