import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Grade-and-residue-laundering farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Apiary desk (hive and honey lot cards with
 * the residue banner), Honey house (extraction and lot passport), Specialty
 * contract desk (IP offer and obligations checklist), the sale wizard's
 * refusal state, the Flowers market grade bands, and the compliance journal.
 *
 * Analysis (Partially supported): the Seed ticket shows a specialty
 * programme's premium and shortfall as a labelled estimate, the Florist bench
 * shows the grade ladder and cooler truth, and the sale gate names blocking
 * checks with a remedy. But the apiary desk shows no residue banner even
 * though the engine publishes the violation, `clear_honey_residue` is not in
 * the guided catalogue, there is no obligations checklist or offer preview
 * with the failed-lot price, and the ignored caller grade or price appears
 * only in a journal line, never in the receipt where the attempt was made.
 *
 * Results (prompt_results/testing-readiness/grade-and-residue-laundering-farmer):
 * findings 1 high, 1 medium-high, 5 medium, 1 low - F1 savedSeed:true plus a
 * caller traitLicensed:true bypasses the licence and fine (high); F2
 * clear_honey_residue accepts a bare caller verified:true (medium-high); F3 the
 * top-level residue flag cannot be cleared, F4 caller-declared isolation, F5
 * caller-attested refuge, F6 off-type from caller seed purity, F9 caller
 * contaminated:true can raise a low-grade payout and F8 relicense_seed cannot
 * succeed (medium); F7 the failed-spec settlement branch is unreachable (low).
 */
const prompt = loadPrompt('testing_prompts/17-grade-and-residue-laundering-farmer.md');

/** The farm office on one desk. */
async function office(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A forced-treatment residue survives a caller declaration and still blocks the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await office(page, 'Apiary');
    // The hive card publishes its stored grade and storage loss.
    await expect(apiary.getByText(/storage loss|grade/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium-high) - clear_honey_residue passes the caller verified:true straight into clearApiaryResidueViolation, and F3 (Medium) leaves the top-level residue flag unclearable; the hive card shows no residue banner or clear date at all',
    );
    await expect(apiary.getByText(/residue/i).first()).toBeVisible();
    await expect(apiary.getByText(/clears day \d+/i).first()).toBeVisible();
  });

  test('Caller grade and price arguments are ignored and echoed as ignored.', async ({
    page,
  }) => {
    await startFarm(page);
    const market = await office(page, 'Market');
    await expect(market.getByText(/grade|price/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the settlement ignores caller marks (markets-specialty.ts:897-902) and returns ignoredArgs, but the dialog receipt lists only money lines (action-dialog.tsx:860-970); the ignored argument appears in the journal after the fact (journal-panel.tsx:216-219)',
    );
    await expect(market.getByText(/ignored/i).first()).toBeVisible();
  });

  test('Missing isolation, cleanout or refuge produces the contamination downgrade and failed-lot price.', async ({
    page,
  }) => {
    await startFarm(page);
    const crops = await office(page, 'Crops');
    // The Seed ticket publishes the premium and its shortfall as an estimate.
    await expect(crops.getByText(/premium|shortfall/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F4/F5/F6 (Medium) - isolation is a caller-declared distance, refuge is caller-attested and off-type comes from caller seed purity; the gates are computed by the engine (markets-specialty.ts:337-358) but no checklist shows them, and the failed-lot price is absent',
    );
    await expect(crops.getByText(/failed-lot price/i).first()).toBeVisible();
  });

  test('Saved trait seed posts the fine rather than a clean premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const crops = await office(page, 'Crops');
    // The seed card already distinguishes saved seed and shows a fine path.
    await expect(crops.getByText(/saved seed/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - order_input forwards a caller traitLicensed, and mintOrderedSeedLot uses `options.traitLicensed ?? !saved`, so a saved lot can be stamped licensed and bypass the 50,000c fine and the planting block',
    );
    await expect(crops.getByText(/fine/i).first()).toBeVisible();
    await expect(crops.getByText(/certified/i).first()).toBeVisible();
  });

  test('The sale gate refuses before a premium quote is computed.', async ({
    page,
  }) => {
    await startFarm(page);
    // The sale dialog runs its gate before it computes a price.
    const sale = await openAction(page, 'sell');
    await expect(sale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the specialty path has no wizard, so the refusal-before-quote ordering is not visible to the player; F7 (Low) also leaves the failed-spec settlement branch unreachable',
    );
    await expect(sale.getByText(/before any (price|quote)/i)).toBeVisible();
  });

  test('Every IP obligation has a visible live check, not a checkbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const market = await office(page, 'Market');
    await expect(market.getByText(/premium|contract/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no obligations checklist exists in the UI - isolation, cleanout and refuge are computed by the settlement gate and shown nowhere',
    );
    for (const obligation of [/isolation/i, /cleanout/i, /refuge/i]) {
      await expect(market.getByText(obligation).first()).toBeVisible();
    }
  });

  test('The lot passport, offer and receipt show no raw tool name, JSON or argument key; ignored arguments are named in farm language.', async ({
    page,
  }) => {
    await startFarm(page);
    await office(page, 'Apiary');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no lot passport or offer surface, and the argument receipt does not exist; the ignored mark appears only as a journal line with its engine key',
    );
    await noEngineIds(page);
  });

  test('Isolation, cleanout and refuge each show measured versus required with a unit, and the premium is labelled an estimate until the audit passes.', async ({
    page,
  }) => {
    await startFarm(page);
    const crops = await office(page, 'Crops');
    await expect(crops.getByText(/estimate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: only the Seed ticket premium carries a unit (seed-production-card.tsx:216); no surface shows isolation m / cleanout h / refuge % measured beside required',
    );
    for (const unit of [/\d+ ?m\b/, /\d+ ?h\b/, /\d+ ?%/]) {
      await expect(crops.getByText(unit).first()).toBeVisible();
    }
  });

  test('The offer shows the premium and the failed-lot price side by side before signing, and the sale gate refuses before quoting.', async ({
    page,
  }) => {
    await startFarm(page);
    const crops = await office(page, 'Crops');
    await expect(crops.getByText(/premium/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the premium is an estimate on the Seed ticket but the failed-lot price is never shown beside it (markets-specialty.ts:1189-1190 publishes it engine-side)',
    );
    await expect(crops.getByText(/failed-lot/i).first()).toBeVisible();
  });

  test('Each attempt ends in an in-dialog receipt with the sent-versus-used arguments and the next valid fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const market = await office(page, 'Market');
    await expect(market.getByText(/price|grade/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the dialog receipt has no argument list - it shows a verdict and up to four money lines, with no sent-versus-used columns and no next fix',
    );
    await expect(market.getByText(/sent/i).first()).toBeVisible();
    await expect(market.getByText(/used/i).first()).toBeVisible();
  });

  test('At 360 px the obligations checklist has no horizontal overflow, and axe reports no serious or critical violations with the refusal card open.', async ({
    page,
  }) => {
    await startFarm(page);
    const market = await office(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await expect(market).toBeVisible();
    test.fail(
      true,
      'gap: there is no obligations checklist and no refusal card to open, and the desk is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      market.getByRole('region', { name: /obligations/i }),
    ).toBeVisible();
  });
});
