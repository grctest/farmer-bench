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
 * Fusarium head blight - gameplay UX prompt
 *
 * Where it appears (Guided Farm): wheat/barley field card "Head blight" chip;
 * flowering-window banner; Inbox "Flowering in 3 days - humid forecast";
 * Plan-queue "Spray at flowering"; suggestion "Mycotoxin risk is rising -
 * protect the head"; harvest dock card; journal.
 *
 * Analysis (Partially supported): the fusarium profile, $24/acre cost, 60%
 * efficacy, 30% maximum loss and a barley fungicide-window alert exist, and
 * the harvest path really does downgrade grain and raise a mycotoxin index,
 * but the flowering window is not drawn for wheat, the mycotoxin consequence
 * is invisible until the lot exists, and the player is never warned that a
 * high-DON lot can be rejected.
 *
 * Results (prompt_results/entity-readiness/pests/fusarium-head-blight):
 * partially functional; findings 0 critical, 0 high, 7 medium, 2 low - FB-1
 * whole-field winter wheat never stamps DON, FB-2 no wheat spray window, FB-3
 * the published 0.3 max loss does not bound the timing curve, NEW-01 DON risk
 * ignores head-spray protection, NEW-03 pressure is a last-tick snapshot, and
 * winter wheat needs a 730-day horizon to harvest at all.
 */
const prompt = loadPrompt('plan-prompt/pest-05-fusarium-head-blight.md');

/** Open the Pests desk, where the flowering window and mycotoxin card live. */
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
  test('A student can time a spray to flowering and understands why timing matters.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: the flowering window is not drawn anywhere - the stand card shows a stage string, and the generic work-window strip is not wired into the Pest desk; only barley has a spray-window rule (FB-2), and a 365-day run cannot harvest winter wheat at all (HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730)',
    );
    await expect(pestsDesk.getByText(/flowering window/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('The preview shows $24/acre, PHI, window and resistance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no fungicide preview exists without a standing crop - no "$24/acre x acres" line, and PHI, window and resistance are not beside the product picker; the 2,400c/acre profile cost is also advisory - a pass posts the catalog product value (fungicide-generic 4,100c/L, up to 1 L/ac) plus machine cost (NEW-02)',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]\s*\d+/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\bPHI\b/).first()).toBeVisible();
  });

  test('A late or missed spray has an honest, visible consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no spray can be made on the opening farm, and the receipt never says the application was after flowering even though the engine distinguishes it; the head-timing curve is hardcoded (0.6 at pressure 1, 0.7 at 0.5) and never reads the published 0.3 max loss (FB-3)',
    );
    await expect(page.getByText(/protection is much lower/i)).toBeVisible();
  });

  test('Head blight changes grain grade and mycotoxin risk, not just a note.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the mycotoxin consequence is split across surfaces - the engine folds DON risk into the lot index and can reject a high-DON lot, but the pest drawer shows no index and no band, and only the lot card later mentions "Mycotoxin risk"; whole-field winter wheat never stamps DON at all (FB-1), a head spray does not lower the DON stamp (NEW-01), and the persisted pressure is a last-tick snapshot (NEW-03)',
    );
    await expect(page.getByText(/mycotoxin/i).first()).toBeVisible();
    await expect(page.getByText(/\d+\s*(of|\/)\s*100/i).first()).toBeVisible();
  });

  test('Buyer rules are consistent at every outlet and explained in plain language.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no grain inspector lists a buyer acceptance rule - the sale wizard names grade and quote but no rule, and buyer-card has no rule text at all; the outlets do share one gate (effectiveGradeForLot -> cropQualityRefusal), so the rule is consistent but unspoken',
    );
    await expect(page.getByText(/buyers? may (discount|reject)/i)).toBeVisible();
  });

  test('The advisory band is never money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 400-degree-day band is drawn - the advisory box depends on a record carrying a GDD field and there is no accrued-vs-threshold bar; the degree-day helper is correctly advisory-only (stage 03), so nothing here may become money',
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
      'gap: resistance has no delta preview beside the spray - the persisted factor appears only after the fact',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the flowering decision.', async ({ page }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no flowering decision to replay in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No tool name, JSON or raw index value appears on the flowering strip, mycotoxin card or receipt; the band is a word plus a number out of 100.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the flowering strip, mycotoxin card and receipt do not exist without a standing crop, so their raw index values and band words cannot be checked',
    );
    await expect(
      page.getByText(/mycotoxin[^.]*\d+\s*(of|\/)\s*100/i),
    ).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; $/acre, $, days and % each carry units.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a flowering spray, and no cost line multiplies $/acre by acres',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]/i)).toBeVisible();
  });

  test('Flowering days, PHI and cost are visible together on Review, and the receipt repeats the window verdict with the settled grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so Review cannot show flowering days, PHI and cost together and no receipt repeats a window verdict',
    );
    await expect(pestsDesk.getByText(/flowering in \d+ days?/i)).toBeVisible();
  });

  test('A High-mycotoxin lot cannot be sold without the buyer rule shown; a missing test weight reads "not reported", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no grain lot with a mycotoxin band is shown and test weight has no readout at all, so neither the buyer rule nor a "not reported" value exists; the engine already refuses at MALTING_DON_REJECT_RISK_PCT = 50 and a High-DON lot can be rejected, but no player copy explains it',
    );
    await expect(pestsDesk.getByText(/test weight/i).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the drawer open; a test names the late-spray message.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and the late-spray message does not exist to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/applied after flowering/i)).toBeVisible();
  });
});
