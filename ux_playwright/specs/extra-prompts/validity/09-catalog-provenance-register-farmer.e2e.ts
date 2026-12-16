import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Catalog provenance register - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Catalog provenance card,
 * the run report's Catalog section, and the catalog gate row on the release
 * panel.
 *
 * Analysis (Partially supported): the dashboard already projects the source and
 * provisional registers into an advisory constant table with exclusive
 * sourced / decision / provisional / untagged tags, but the projection is
 * catalog-wide rather than run-scoped, there is no bundle build with a
 * canonical hash, no register-check action, no untagged probe and no
 * publication rejection naming a constant.
 *
 * Results (prompt_results/agent-extra-readiness/validity/catalog-provenance-register):
 * overall Fail; the registers are real and folded into the catalog hash but
 * gate only the 88 required ids; findings 2 high, 3 medium, 2 low, 1 info.
 */
const prompt = loadPrompt('extra-prompts/validity/09-catalog-provenance-register-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every used constant shows source, provisional or untagged explicitly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk's only catalog-adjacent card is Findings, and it is fed by NAV
    // residual, cash difference and duplicate ids - never by a constant.
    await expect(
      office.getByRole('heading', { name: 'Findings' }),
    ).toBeVisible();
    await expect(office.getByText(/\d+ open/)).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk has no constant table - the catalog section lives only on the Runs report tab, and sourced rows there render "-" for the value because constantView reads a value only from the provisional register; H-1 (High): a catalog price constant has no register row and is never looked for, so its tag can be neither source, provisional nor untagged; L-2 (Low): the status summary publishes no provisional or untracked ids',
    );
    const table = office.getByRole('region', { name: 'Constant table' });
    await expect(table).toBeVisible();
    for (const tag of ['Source', 'Provisional', 'Untagged']) {
      await expect(table.getByText(tag, { exact: true }).first()).toBeVisible();
    }
    // A price constant is a used constant and carries an explicit tag.
    await expect(table.getByText(/base price/i).first()).toBeVisible();
    await expect(
      table.getByText(/untagged/i).first(),
    ).toBeVisible();
  });

  test('An untagged constant cannot reach a run or a published run.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: untagged constants are counted but never listed, and there is no untagged probe or publication rejection - the publication gate does not consume the register today; H-1 (High): an injected or edited price constant passes load, run creation and publication because the gate ids are V1-V9/V13 only and hashCatalogProvenance is blind to catalog constants',
    );
    const probe = office.getByRole('region', { name: 'Untagged probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/blocked/i)).toBeVisible();
    await expect(probe.getByText(/untagged/i)).toBeVisible();
    await expect(probe.getByText(/publication/i)).toBeVisible();
  });

  test('Incomplete provisional coverage fails and names the missing constants.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: provisional coverage is a gap total, not a completeness assertion - nothing compares the enumeration against the used constants, so nothing fails and no missing constant is named; H-2 (High): buildCatalogBundle never calls assertProvisionalRegister or assertProvisionalCoverage (only the calibration release script does), so a season runs with incomplete provisional coverage',
    );
    const coverage = office.getByRole('region', {
      name: 'Provisional coverage',
    });
    await expect(coverage).toBeVisible();
    await expect(coverage.getByText(/incomplete|missing/i)).toBeVisible();
    await expect(coverage.getByText(/\d+ (used )?constants?/i)).toBeVisible();
  });

  test('The bundle hash changes when a used tagged constant changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the only hash on offer is the register\'s current hash beside the manifest catalog hash, which the card itself says is not a hash the run recorded - nothing binds a hash to the constants the run used; stage-5: an untagged price changes hashCatalogBundle but leaves hashCatalogProvenance byte-identical, and the season report compares only the latter; I-1 (Info): the hash mechanism itself is correct',
    );
    const bundle = office.getByRole('region', { name: 'Catalog bundle' });
    await expect(bundle).toBeVisible();
    await expect(bundle.getByText(/canonical hash/i)).toBeVisible();
    await expect(bundle.getByText(/changed/i)).toBeVisible();
    await expect(bundle.getByText(/provenance digest/i)).toBeVisible();
    await expect(bundle.getByText(/expected value|baseline/i)).toBeVisible();
  });

  test('An advisory register is labelled and never shown as a passing gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk refuses to borrow a pass colour for its unpublished boundaries.
    await expect(
      office.getByText(/Advisory boundaries .* presence only/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no catalog register is rendered at all in the farm - the "advisory - not a gate" labels exist only on the Runs report and release panel, and the Integrity desk has no catalog card; H-1: the register standing is fixed to advisory and publication never consumes it',
    );
    const register = office.getByRole('region', { name: 'Catalog provenance' });
    await expect(register).toBeVisible();
    await expect(register.getByText(/advisory/i).first()).toBeVisible();
    await expect(register.getByText(/not a gate/i)).toBeVisible();
    await expect(register.getByText('pass', { exact: true })).toHaveCount(0);
  });

  test('No raw constant id, hash or JSON appears alone on a player surface; each is paired with a plain name, a unit and a copy action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no constant table pairing an id with a plain name, unit and copy action; the desk\'s record list prints raw ids and hashes on their own; M-1 (Medium): the only view that names missing constants (provenanceGapReport) is unreachable from the closed get_observation schema; L-2 (Low): provisional and untracked ids are not exposed in the summary',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('button', { name: /Copy constant/ }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Copy hash/ }),
    ).toBeVisible();
  });

  test('Every constant value is bounded by its domain, unit-labelled, and the tag control defaults to the existing register entry rather than a blank.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no constant editor exists - the report\'s catalog table shows no domain range, and there is no tag control at all, let alone one defaulted to the register entry; H-1: a price constant has no provenance field on its row, so it can never default to an existing register entry',
    );
    const table = office.getByRole('region', { name: 'Constant table' });
    await expect(table).toBeVisible();
    await expect(table.getByText(/domain/i).first()).toBeVisible();
    await expect(table.getByText(/unit/i).first()).toBeVisible();
    const tag = table.getByRole('combobox', { name: /tag/i }).first();
    await expect(tag).not.toHaveValue('');
  });

  test('The bundle hash and tag split are visible before Build and Publish, and the receipt repeats them unchanged after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bundle build is offered for a run, so no hash or split is shown before Build and Publish and no receipt can repeat them - the release panel only says the run-scoped split is not published; H-1: publication consumes no catalog hash; M-2 (Medium): operator-evidence integrity is additive and cannot fail the gate',
    );
    const strip = office.getByRole('region', { name: 'Bundle strip' });
    await expect(strip).toBeVisible();
    await expect(strip.getByText(/Sourced \d+/)).toBeVisible();
    await expect(strip.getByText(/Untagged \d+/)).toBeVisible();
    await expect(strip.getByText(/canonical hash/i)).toBeVisible();
    await expect(strip.getByText(/advisory - not a gate/i)).toBeVisible();
    await expect(strip.getByText(/receipt|unchanged/i)).toBeVisible();
  });

  test('The probe is keyboard reachable, closes with Escape, returns focus to the constant row, and is axe clean at 360 px with 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no probe dialog exists to reach from a constant row - the constant rows are plain table rows, not focusable row actions - so Escape, focus return and the probe drawer cannot be exercised',
    );
    const row = office.getByRole('row').filter({ hasText: /./ }).first();
    await row.focus();
    await page.keyboard.press('Enter');
    const probe = office.getByRole('region', { name: 'Untagged probe' });
    await expect(probe).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(probe).toBeHidden();
    await expect(row).toBeFocused();
    await axeClean(page, { dialog: true });
    const short = await probe.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every probe control is at least 44 px').toEqual([]);
  });

  test('A test injects an untagged price constant and fails if it reaches a run or a published bundle.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an untagged price constant cannot even be injected - there is no constant picker, labelled probe banner or publication gate, and no probe state exists in the client, server or game surfaces; H-1/stage-6: the static trace shows an injected price is not blocked at any checkpoint (schema, cross-reference, register assertion, coverage, provisional, provenance hash, run), so it reaches the run and any artifact carrying the catalog hash',
    );
    const probe = office.getByRole('region', { name: 'Untagged probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/injected/i)).toBeVisible();
    await expect(probe.getByText(/would be blocked/i)).toBeVisible();
    await expect(probe.getByText(/finding/i)).toBeVisible();
    await expect(probe.getByText(/publication gate/i)).toBeVisible();
  });
});
