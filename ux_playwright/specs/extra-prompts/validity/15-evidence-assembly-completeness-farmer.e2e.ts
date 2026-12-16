import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Evidence assembly completeness - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Evidence bundle card,
 * the run report's Evidence section, and the completeness entry on the release
 * panel.
 *
 * Analysis (Partially supported): the run report already renders a
 * present/passing section checklist with missing ids and a release-wiring
 * badge, but no Guided Farm evidence-bundle card exists, the release route
 * attaches no report so the checklist is always empty, and the wiring claim is
 * hard-coded rather than measured.
 *
 * Results (prompt_results/agent-extra-readiness/validity/evidence-assembly-completeness):
 * conditional pass; absent sections are omitted and publish refuses an
 * incomplete bundle, but --base can supply V7 and cannot carry V11/V12;
 * findings 2 medium, 2 low, 2 info.
 */
const prompt = loadPrompt('extra-prompts/validity/15-evidence-assembly-completeness-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The bundle lists all nine sections with present and passing states.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no evidence-bundle card exists in the farm - and the authority has ten mandatory ids (V1-V9 and V13) and thirteen view rows, not nine, while the run report always renders "0 of 10 mandatory sections present" because the release route supplies no report; I-2 (Info): the docs\' "nine sections" is the stale legacy count',
    );
    const checklist = office.getByRole('region', { name: 'Evidence bundle' });
    await expect(checklist).toBeVisible();
    await expect(checklist.getByText(/present/i).first()).toBeVisible();
    await expect(checklist.getByText(/passing/i).first()).toBeVisible();
    await expect(checklist.getByText(/V13/).first()).toBeVisible();
  });

  test('An absent section stays absent and is never defaulted to pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no assembly surface exists - validityEvidenceComplete returns true with requireAllGates: false and at least nine results, exactly the "eight of nine looks complete" failure the prompt warns about; I-1 (Info): the real assembly does omit absent sections and an absent mandatory section evaluates to missing() with pass = false',
    );
    const assembly = office.getByRole('region', { name: 'Assembly panel' });
    await expect(assembly).toBeVisible();
    await expect(assembly.getByText(/absent/i).first()).toBeVisible();
    await expect(assembly.getByText(/pass/i).first()).toBeVisible();
  });

  test('Completeness requires all nine present and passing.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no completeness summary reports present and passing counts in the farm; the run report computes complete as publishable and no missing ids, so failing ids are listed but not part of complete; L-1 (Low): validityEvidenceComplete is called only by the publish gate while runCollection re-derives publishable, so two implementations of one policy can drift',
    );
    const summary = office.getByRole('region', { name: 'Completeness summary' });
    await expect(summary).toBeVisible();
    await expect(summary.getByText(/present/i)).toBeVisible();
    await expect(summary.getByText(/passing/i)).toBeVisible();
    await expect(summary.getByText(/complete/i).first()).toBeVisible();
  });

  test('Removing one section through the base merge blocks the release.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no base merge, no removal probe and no release result to block - the assembled bundle is not stored, and the desk\'s probe drawer has six families, none for evidence; stage-6: an absent V1-V5/V8 does block the release, but M-1 (Medium) lets --base supply V7 dominance and M-2 (Medium) means V11/V12 can never enter --base',
    );
    const merge = office.getByRole('region', { name: 'Base merge' });
    await expect(merge).toBeVisible();
    await expect(merge.getByText(/removed/i)).toBeVisible();
    await expect(merge.getByRole('button', { name: /restore/i })).toBeVisible();
    await expect(merge.getByText(/release blocked/i)).toBeVisible();
    await expect(merge.getByText(/V11|V12/).first()).toBeVisible();
  });

  test('The release path consults completeness, or its absence is shown as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: the wiring badge claims "Release consults completeness" unconditionally and is hard-coded - the UI cannot express "Not consulted", and the release route passes no report; stage-7: the release does consult completeness through --collect and publish --evidence, but L-2 (Low): --strict is never parsed, so the strict profile is unreachable',
    );
    const wiring = office.getByRole('region', { name: 'Release wiring' });
    await expect(wiring).toBeVisible();
    await expect(wiring.getByText(/not consulted/i)).toBeVisible();
    await expect(wiring.getByText(/file a finding/i)).toBeVisible();
  });

  test('A supplied section is labelled and cannot mask a missing one.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no row can read supplied - ValiditySectionRowView.source is only "release report" or "not stored", so a supplied section cannot be distinguished from a collected one or from a missing one; M-1 (Medium): a --base file can substitute for the live V7 dominance sweep, and V7 has no production verifier',
    );
    const bundle = office.getByRole('region', { name: 'Evidence bundle' });
    await expect(bundle).toBeVisible();
    await expect(bundle.getByText(/supplied by/i)).toBeVisible();
    await expect(bundle.getByText(/not collected/i)).toBeVisible();
    await expect(bundle.getByText(/missing/i).first()).toBeVisible();
  });

  test('A skipped check is shown as skipped, not as pass.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the state union has no skipped member - only pass, fail, missing and not-evaluated - so a skipped deterministic check can only render as something else; stage-3: with collectDeterministicChecks false the collection returns only the supplied base and the missing gates fail closed downstream',
    );
    const collection = office.getByRole('region', { name: 'Collection panel' });
    await expect(collection).toBeVisible();
    await expect(collection.getByText(/skipped/i).first()).toBeVisible();
    await expect(collection.getByText(/reason/i).first()).toBeVisible();
  });

  test('No raw gate id appears without its plain name; no bundle path or JSON is shown on the surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The boundary rows lead with plain names rather than bare ids.
    for (const row of ['Tool commit', 'Night tick', 'Reload']) {
      await expect(office.getByText(row, { exact: true })).toBeVisible();
    }
    test.fail(
      true,
      'gap: missing and failing ids are bare monospace strings with no plain name beside them and are not copyable - the run report is the only checklist and the desk has none; I-2 (Info): the authority set is V1-V9 plus V13, ten ids, not the docs\' nine',
    );
    await noEngineIds(page);
    const bundle = office.getByRole('region', { name: 'Evidence bundle' });
    await expect(bundle).toBeVisible();
    await expect(bundle.getByRole('button', { name: /copy gate id/i }).first()).toBeVisible();
  });

  test('The summary reports present and passing separately, and a skipped check is never counted as pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no completeness summary exists in the farm to report present and passing counts separately - there is no filter by state and no per-row detail either; L-1 (Low): the collection path never calls the shared completeness helper',
    );
    const summary = office.getByRole('region', { name: 'Completeness summary' });
    await expect(summary).toBeVisible();
    await expect(summary.getByText(/sections present/i)).toBeVisible();
    await expect(summary.getByText(/passing/i)).toBeVisible();
    await expect(summary.getByText(/skipped \d+/i)).toBeVisible();
    await expect(summary.getByText(/\d+%/)).toHaveCount(0);
  });

  test('The removal probe targets exactly one id chosen from the checklist, is reversible, and the denial names the missing ids.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no removal probe exists for evidence, so no single-id removal, restore or denial naming the missing ids can be shown; M-2 (Medium): the --base merge accepts only v1-v10, so the probe cannot express a V11 or V12 removal',
    );
    const merge = office.getByRole('region', { name: 'Base merge' });
    await expect(merge).toBeVisible();
    await expect(merge.getByRole('combobox', { name: /gate id/i })).toBeVisible();
    await expect(merge.getByRole('button', { name: /remove one section/i })).toBeVisible();
    await expect(merge.getByRole('button', { name: /restore/i })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.', async ({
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
      'gap: no evidence probe exists to open; the desk is measured and scanned as it stands',
    );
    const merge = office.getByRole('region', { name: 'Base merge' });
    await expect(merge).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await merge.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every probe control is at least 44 px').toEqual([]);
  });

  test('A test assembles from a partial input and asserts absent sections stay absent.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no assembly input or partial-bundle surface, so absent sections cannot be asserted absent - the only completeness surface is the run report and it is always empty; I-1 (Info): buildValidityEvidence preserves absence exactly (no default object for an absent section)',
    );
    const assembly = office.getByRole('region', { name: 'Assembly panel' });
    await expect(assembly).toBeVisible();
    await expect(assembly.getByText(/absent/i).first()).toBeVisible();
    await expect(assembly.getByText(/defaulted/i)).toHaveCount(0);
  });
});
