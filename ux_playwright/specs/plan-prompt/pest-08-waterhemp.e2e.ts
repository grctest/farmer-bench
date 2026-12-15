import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Waterhemp - gameplay UX prompt
 *
 * Where it appears (Guided Farm): field weed map with patches; "Waterhemp"
 * chip; Inbox "Waterhemp escapes spotted"; Plan-queue "Cultivate field" /
 * "Herbicide pass"; suggestion "Resistance is rising - rotate your tool";
 * plant-back warning when choosing next crop; journal.
 *
 * Analysis (Partially supported): the engine already carries waterhemp cost,
 * efficacy, seedbank, resistance, carryover and plant-back, and the Weed
 * screen exposes most of them as a table, but there is no tool ladder, no
 * patch map, no plant-back dialog at planting time, and no player-facing
 * receipt that joins this year's spend to next year's constraint.
 */
const prompt = loadPrompt('plan-prompt/pest-08-waterhemp.md');

/** Open the Pests desk, where the weed screen and tool ladder live. */
async function pests(page: Page) {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Weed screen' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can scout waterhemp, pick a tool and understand the cost without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByText(
        'No weed pressure or carryover reported. Scout a field to start the record.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no waterhemp patch or tool ladder reaches the desk - the weed screen is an empty table and the scout ladder exists only inside the scout result payload',
    );
    await expect(pestsDesk.getByText(/waterhemp escapes/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('The ladder shows efficacy (85%), resistance effect and plant-back restriction.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no tool ladder is rendered - its efficacy, resistance effect and plant-back columns exist only in the scout result, never as desk rows',
    );
    await expect(pestsDesk.getByRole('table', { name: /tool ladder/i })).toBeVisible();
    await expect(pestsDesk.getByText(/85%/)).toBeVisible();
  });

  test('Resistance visibly rises with repeated same-mode use and reduces control.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByRole('heading', { name: 'Resistance history' }),
    ).toBeVisible();
    await expect(
      pestsDesk.getByText(
        'No spray or treatment records reported, so there is no resistance history yet.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no resistance meter is shown - the history panel is empty on the opening farm and no one-line causal sentence links repeated modes to reduced control',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('Seedbank trend responds to control choices.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the seedbank is only published inside a weed alert as one cell with a one-season projection - there is no multi-year trend that responds to a control choice',
    );
    await expect(page.getByText(/seedbank (fell|trend)/i)).toBeVisible();
  });

  test('Plant-back is refused with a specific, recoverable message.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no plant-back dialog exists before planting - the check happens inside plant_field as a refusal, so no allowed-crop list or recoverable message is offered first',
    );
    await expect(
      page.getByText(/plant-back window has not passed/i),
    ).toBeVisible();
  });

  test('Yield loss up to 30% reaches the harvested lot and sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no weed competition state exists on the opening farm, and the harvest attribution names causes rather than a final loss with no settled lot or sale price',
    );
    await expect(pestsDesk.getByText(/yield loss/i).first()).toBeVisible();
  });

  test('The advisory band is never money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 250-degree-day band is shown, and the weed projection is marked advisory only inside its caption',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('The AI cockpit explains the tool choice and resistance bet.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no weed tool decision trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No tool id, mode code or JSON appears on the ladder or receipt; each tool has a plain name and a one-line mode.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no ladder or receipt is rendered, and the weed screen prints raw mode keys and values in its table columns',
    );
    await expect(page.getByRole('region', { name: /tool ladder/i })).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; $/acre, %, months and days carry units, and the reference cost is labelled as one.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a herbicide pass, and the reference cost is not shown as a labelled reference anywhere',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/reference cost/i)).toBeVisible();
  });

  test('The Review step shows cost, resistance delta and plant-back together before Apply, and the receipt settles the same lines.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no herbicide action can be opened, so Review shows no cost, resistance delta or plant-back together and no receipt settles them',
    );
    await expect(page.getByText(/resistance \+\d+/i)).toBeVisible();
  });

  test('A missing seedbank history reads "no history yet", not zero; a blocked tool names its plant-back reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: a missing seedbank reads "not published (only inside a weed alert)", never "no history yet", and no tool row exists to be blocked',
    );
    await expect(pestsDesk.getByText(/no history yet/i)).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the drawer open; a test names the plant-back refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a weed record, and the plant-back refusal does not exist to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/cannot follow that herbicide/i)).toBeVisible();
  });
});
