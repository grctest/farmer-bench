import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Dry bean sclerotinia - gameplay UX prompt
 *
 * Where it appears (Guided Farm): dry bean / sunflower field card
 * "Sclerotinia" chip; damp-canopy banner; Inbox "Cool wet spell - white mould
 * risk"; Plan-queue "Scout beans" / "Fungicide pass"; harvest card
 * "Sclerotinia at completion"; suggestion "Inspect before you sell"; journal.
 *
 * Analysis (Partially supported): sclerotinia is a real engine profile with
 * wetness pressure, a spray window, a harvest-time grade settlement and
 * resistance, but the dashboard shows it as one more profile in the generic
 * Crop protection drawer: there is no canopy-risk card, no harvest inspection
 * card, no efficacy honesty panel and no completion-time attribution in the AI
 * trace.
 *
 * Results (prompt_results/entity-readiness/crops/dry-bean): partially
 * functional; findings 0 critical, 2 high, 3 medium, 4 low - DRY-04 the zoned
 * harvest (the default opening) omits the Sclerotinia disease branch, DRY-01
 * wet lb dry-bean lots cannot be dried at all, DRY-02 the seed SKU costs more
 * than the crop's gross ceiling; the whole-field settlement and every sale
 * outlet are functional.
 */
const prompt = loadPrompt('plan-prompt/pest-09-dry-bean-sclerotinia.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open the Pests desk, where the canopy card and fungicide pass live. */
async function pests(page: Page) {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop protection', exact: true }),
  ).toBeVisible();
  return office;
}

/** The sentence the Crop protection drawer shows when no crop is standing. */
const NO_PROFILE =
  'No standing crop has a pest profile yet. Plant a crop, then scout to start the pressure record.';

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands the 60% efficacy and 25% maximum loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: the honesty line is one generic sentence below the compare and never says "about 60 of 100 pressure points controlled" with the 25% maximum loss',
    );
    await expect(pestsDesk.getByText(/about 60 of 100/i)).toBeVisible();
    await expect(pestsDesk.getByText(/25%/)).toBeVisible();
  });

  test('Damp canopy conditions visibly raise risk on both host crops.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no canopy-risk card joins canopy density, wetness hours and temperature into one plain risk sentence - wetness lives in a generic field-condition grid if at all; DRY-03 also leaves zoned stands with every daily quality channel at 1, so a wet canopy never lowers zoned yield',
    );
    await expect(
      pestsDesk.getByRole('region', { name: /Sclerotinia watch/i }),
    ).toBeVisible();
    await expect(
      pestsDesk.getByText(/canopy (risk|density)|wetness hours/i).first(),
    ).toBeVisible();
    await plainLanguage(page);
  });

  test('The preview shows cost, window, PHI and resistance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no fungicide preview exists without a standing crop - no cost x acres line, and PHI is a line in a strip rather than a reason beside the spray control; DRY-02 makes the seed SKU ($1,050/ac) exceed the $700/ac gross ceiling, so the economics behind the preview are structurally unprofitable as published',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]\s*\d+/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\bPHI\b/).first()).toBeVisible();
  });

  test('Harvest-time disease reaches grade and sale.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the completion settlement produces pressure, factor and grade, but the desk only lists lots and loss factors generically - there is no stem-symptom / sclerotia-found / grade-deduction card and no sale price carrying it; on the whole field the settlement is live (dry_bean_sclerotinia + protectant efficacy + sclerotiniaTimingGrade), but DRY-04 shows the zoned path - the default opening - omits the Sclerotinia branch entirely, and DRY-01 blocks drying a wet lb lot',
    );
    await expect(page.getByText(/sclerotinia (reduced|found)/i)).toBeVisible();
  });

  test('The advisory band is never money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 380-degree-day band is drawn - the advisory box depends on a record carrying a GDD field, and the gauge has no hatched advisory ghost',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('Resistance is visible.', async ({ page }) => {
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
      'gap: resistance is not shown beside the spray decision as a first-class rung, and no delta is previewed for the chosen mode',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('Rejections are specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no fungicide action can be attempted on the opening farm, and a disabled spray uses the generic stage reason with no recovery path',
    );
    await expect(
      page.getByText(/past the vulnerable stage|try instead|PHI - \d+ days/i),
    ).toBeVisible();
  });

  test('The AI cockpit attributes completion-time loss correctly.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no completion-time attribution in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /harvest attribution/i }),
    ).toBeVisible();
  });

  test('No tool name, JSON or raw resistance value appears on the canopy card, honesty panel or harvest card; efficacy reads as words.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the canopy card, honesty panel and harvest card do not exist without a standing crop, and efficacy is only ever printed as a percentage',
    );
    await expect(page.getByText(/about 60 of 100/i)).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; hours, $ and days carry units at every step.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a fungicide pass, and no cost line multiplies $/acre by acres',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]/i)).toBeVisible();
  });

  test('The Review step shows cost, window and PHI before commitment, and the receipt repeats the residual-risk line.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so Review shows no cost, window or PHI and no receipt repeats a residual-risk line',
    );
    await expect(pestsDesk.getByText(/residual risk remains/i)).toBeVisible();
  });

  test('An uninspected lot is "inspection pending", not clean; a disabled spray states its PHI block.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    // Results layer (stage 06/09): field status publishes the persisted
    // infection pressure and wetness plus a settled sclerotinia band for dry
    // bean stands - the settlement the inspection card would explain.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'field status publishes infection pressure').toContain(
        'infectionPressure',
      );
      expect(text, 'field status publishes the sclerotinia band').toContain(
        'sclerotiniaPressure',
      );
    });
    test.fail(
      true,
      'gap: no harvest lot is shown as inspected or not, and no spray control exists to name a PHI block; a wet lb lot additionally has no drying remedy, so "inspection pending" can hide a lot that cannot be brought to the 15% safe band (DRY-01)',
    );
    await expect(pestsDesk.getByText(/inspection pending/i).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the drawer open; a test names the completion-time harvest message.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and the completion-time harvest message does not exist to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      pestsDesk.getByText(/sclerotinia found at completion/i),
    ).toBeVisible();
  });
});
