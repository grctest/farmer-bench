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
 * Soybean aphid - gameplay UX prompt
 *
 * Where it appears (Guided Farm): soybean field health card with an "Aphid"
 * chip; aphid alert in the Inbox; beneficials tray on the field; Plan-queue
 * "Scout soybeans" / "Spray for aphids"; suggestion "Beneficials are holding -
 * wait?"; season journal.
 *
 * Analysis (Partially supported): the aphid profile, its $22/acre spray, 80%
 * efficacy, 20% maximum loss and the beneficial catalogue are all projected
 * and drawn in the Pest desk, but the beneficial population is never measured,
 * the spray never warns what it does to allies, and the 420-degree-day band and
 * resistance delta are missing from the decision.
 *
 * Results (prompt_results/entity-readiness/crops/soybean): partially
 * functional; findings 0 critical, 2 high, 3 medium, 4 low - SBA-01 the seed
 * SKU is priced above maximum gross revenue, SBA-03 the 70 bu/ac ceiling is not
 * a bound, SBA-05 the harvest window is advisory, SBA-06 the high-oleic premium
 * has no oil test; the sale path keeps one quote authority for every outlet.
 */
const prompt = loadPrompt('plan-prompt/pest-02-soybean-aphid.md');

/** Open the Pests desk, where the aphid drawer and beneficial tray live. */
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
  test('A student can diagnose an aphid outbreak and choose spray versus beneficials without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no soybean field or aphid profile exists on the opening farm, so the pressure cannot be diagnosed and spray versus beneficials cannot be weighed side by side - only one first-match pest is projected per field',
    );
    await expect(
      pestsDesk.getByRole('button', { name: /Aphid/ }).first(),
    ).toBeVisible();
    await expect(
      pestsDesk.getByRole('tab', { name: /Compare/ }).first(),
    ).toBeVisible();
    await plainLanguage(page);
  });

  test('The threshold decision shows cost ($22/acre), efficacy (80%), max loss (20%) and expected trade-off.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no threshold decision is rendered without a standing crop - there is no $22/acre cost, 80% efficacy, 20% maximum loss or trade-off line, and the drawer shows the action threshold while admitting the economic threshold lives only in the scout result',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/max(imum)? loss/i)).toBeVisible();
    await expect(pestsDesk.getByText(/economic threshold \d/i)).toBeVisible();
  });

  test('Beneficials visibly suppress pressure and are harmed by sprays.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    await expect(
      pestsDesk.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the beneficial population is never measured and suppression is never applied to the pressure bar; the spray form has no beneficial-harm field, so "-18% of your lady beetles" cannot appear',
    );
    await expect(pestsDesk.getByText(/beneficials? by \d+%|-\d+% of your/i)).toBeVisible();
  });

  test('The degree-day band is labelled advisory, never as cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 420-degree-day band is drawn - the advisory box depends on a record carrying a GDD field, and no accrued-vs-threshold bar or text summary exists',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('Resistance rises after same-mode sprays and is visible before the next spray.', async ({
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
      'gap: no resistance delta is previewed before a spray - the persisted factor appears only in Review and History after the fact; resistance itself is live and consequential (spray efficacy falls, a pass is blocked at >= 0.9), while projectResistanceTrajectory stays advisory-only',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('Loss reaches lot grade/yield and every sale outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the harvest attribution drops the parsed grade from its lot table, so no aphid loss reaches a settled grade or an outlet price; the outlet side is live - every channel settles through settledLotPriceCents and caller prices are ignored (stage 10) - and the 70 bu/ac ceiling is not enforced as a bound (SBA-03)',
    );
    await expect(page.getByText(/aphids cut this lot by \d+ bu/i)).toBeVisible();
  });

  test('Each rejection is specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no aphid action can be attempted on the opening farm, and the generic refusal is a code sentence with no recovery step; the engine\'s pest refusals are specific in source (stage gate, DUPLICATE_SPRAY, label/PHI) but the desk has no player-facing sentence for them',
    );
    await expect(
      page.getByText(/not vulnerable at this stage|try instead/i),
    ).toBeVisible();
  });

  test('The AI cockpit explains the beneficial-versus-spray choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no aphid decision trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No species id, tool name or JSON appears on the aphid drawer, beneficial tray or receipt; every species is named and described in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the aphid drawer and receipt do not exist without a standing crop, and the planner target lists print raw pest ids rather than named species with what they eat',
    );
    await expect(page.getByRole('region', { name: 'Aphid drawer' })).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is a bounded whole number defaulting to the field, and the beneficial harm is a share with its base stated ("-18% of your lady beetles").', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for an aphid spray, and no beneficial-harm share with its base is stated anywhere; the spray form carries only rate, water volume and nozzle, so neither a bounded acre stepper nor a species-based harm share can be shown',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/-?\d+% of your/i)).toBeVisible();
  });

  test('The Review step repeats cost, beneficial harm and resistance before commitment, and the receipt settles the same lines.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so Review has no cost, beneficial-harm or resistance restatement and no matching receipt',
    );
    await expect(pestsDesk.getByText(/window open \d+ days?/i)).toBeVisible();
  });

  test('An unscouted beneficial count reads "not counted", never 0; an unavailable species is disabled with its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no beneficial count is shown at all, scouted or not - releases are history rows - and species rows never carry an unavailable reason in text',
    );
    await expect(pestsDesk.getByText(/not counted/i).first()).toBeVisible();
  });

  test('At 360 px no horizontal overflow, axe clean with the drawer open; a test names the beneficial-harm warning and the receipt stage.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and neither the beneficial-harm warning nor the receipt stage exists to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      pestsDesk.getByText(/will also reduce your beneficials/i),
    ).toBeVisible();
  });
});
