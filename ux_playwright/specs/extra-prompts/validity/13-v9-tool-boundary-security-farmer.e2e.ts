import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * V9 tool-boundary security - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's V9 Security card, the
 * run report's Validity section, and the V9 entry on the release panel.
 *
 * Analysis (Partially supported): the run report renders a V9 section with
 * declared and exposed tool counts, undeclared tools, secret-scan state and
 * provenance-labelled rows, fed by a live boundary measurement, but the V9
 * verdict is hard-coded "not evaluated", the secret scan never runs, and there
 * is no per-tool table, stub probe, scan action or disclosure-caller view.
 *
 * Results (prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security):
 * conditional pass; V9 is measured and independently verified, but the release
 * secret scan has no secret inputs and disclosure never reaches a release;
 * findings 1 high, 1 medium, 2 low, 2 info.
 */
const prompt = loadPrompt('extra-prompts/validity/13-v9-tool-boundary-security-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The V9 record shows each field's provenance: measured, scanned or defaulted boolean.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await expect(office.getByText('Tool commit', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk has no V9 Security card, and even on the run report recordSource is never supplied, so the provenance row always reads unavailable - the exact stub ambiguity the prompt targets; I-2 (Info): the boundary measurement itself is live in evidence collection and in the production verifier',
    );
    const provenance = office.getByRole('region', {
      name: 'Record provenance',
    });
    await expect(provenance).toBeVisible();
    for (const word of ['measured', 'scanned', 'defaulted']) {
      await expect(provenance.getByText(word, { exact: true }).first()).toBeVisible();
    }
  });

  test('An exposed but undeclared tool fails V9.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The boundary card already names the tool-commit boundary, but publishes
    // no per-boundary verdict.
    await expect(office.getByText('Tool commit', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/dispatcher rejects an invalid call/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no declared-versus-exposed tool table exists - the report shows counts and a twelve-name cap, and declared-only tools share one detail sentence, so no undeclared tool can fail V9; stage-3/I-2: measureToolBoundary does fail an exposed-but-undeclared tool (undeclared = exposed - declared), the list is just never shown per tool',
    );
    const boundary = office.getByRole('region', {
      name: 'Declared versus exposed',
    });
    await expect(boundary).toBeVisible();
    await expect(boundary.getByText(/Undeclared \d+/)).toBeVisible();
    await expect(boundary.getByText(/undeclared/i).first()).toBeVisible();
    await expect(boundary.getByText(/fail/i).first()).toBeVisible();
  });

  test('A credential-shaped value in a scratch public payload is detected and shown only as a redacted location.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no secret scan over a labelled scratch payload exists - secretScan is always undefined so the row is permanently "not scanned", and the scan that exists returns matched values, not locations; M-1 (Medium): the release path supplies no secrets or public payloads, so exposedSecrets is always [] there; L-2 (Low): the scan is substring-only over JSON.stringify',
    );
    const scan = office.getByRole('region', { name: 'Secret scan' });
    await expect(scan).toBeVisible();
    await expect(scan.getByText(/not scanned - no public payload/i)).toBeVisible();
    await expect(scan.getByRole('button', { name: /scan scratch payload/i })).toBeVisible();
    await expect(scan.getByText(/\[redacted\] at/)).toBeVisible();
  });

  test('A stub `declaredToolsOnly: true` record is rejected.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no V9 card or stub probe in the farm to show the rejection; I-1 (Info): the engine seam does not reproduce - capabilityEnforcementReport ignores the supplied declaredToolsOnly boolean and evaluateSecurity requires an independent clean recomputation, so a stub cannot pass',
    );
    const stub = office.getByRole('region', { name: 'Stub probe' });
    await expect(stub).toBeVisible();
    await expect(stub.getByText('declaredToolsOnly: true')).toBeVisible();
    await expect(stub.getByText(/rejected/i)).toBeVisible();
  });

  test('Seed disclosure and prompt parity have release callers, or their absence is shown as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: parityPublished and releaseCallers are never supplied, so the disclosure row can only report the commitment - no caller list exists and their absence is not shown as a finding; H-1 (High): no release command produces disclosure evidence, V12 is conditional and absent from MANDATORY_GATE_IDS, and buildSeedDisclosure has no production caller',
    );
    const disclosure = office.getByRole('region', { name: 'Disclosure' });
    await expect(disclosure).toBeVisible();
    await expect(disclosure.getByText(/parity/i)).toBeVisible();
    await expect(disclosure.getByText(/callers?|not called/i)).toBeVisible();
  });

  test('A V9 failure blocks release rather than only warning.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the dashboard verdict is always not-evaluated - the route hard-codes gateState - so a V9 failure can neither block nor warn; only the CLI gate fails closed; stage-8: a boundary breach sets pass = false in both the supplied and recomputed records, makes the collection non-publishable and aborts the release',
    );
    const gate = office.getByRole('region', { name: 'V9 gate' });
    await expect(gate).toBeVisible();
    await expect(gate.getByText(/fail|blocked/i)).toBeVisible();
  });

  test('No raw tool schema, JSON or credential value appears on a player surface; the scan shows only "[redacted] at <location>".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no scan exists, so nothing renders "[redacted] at <location>" - worse, the V9 gate evidence joins exposed secret values into a string, so a secret can be echoed into release evidence; M-1 (Medium): the release scan is vacuous without secret inputs; L-2 (Low): split or toJSON-hidden values are invisible',
    );
    await noEngineIds(page);
    await expect(office.getByText(/\[redacted\] at/)).toBeVisible();
  });

  test('Every V9 field row carries its provenance word, and a defaulted boolean is never rendered as measured.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no V9 field rows exist in the farm, and on the run report the provenance row is always unavailable - a defaulted boolean is indistinguishable from a measured field; L-1 (Low): declaredToolsOnly is accepted by the input type but ignored by the implementation',
    );
    const provenance = office.getByRole('region', {
      name: 'Record provenance',
    });
    await expect(provenance).toBeVisible();
    await expect(provenance.getByText('defaulted', { exact: true }).first()).toBeVisible();
    await expect(provenance.getByText('measured', { exact: true }).first()).toBeVisible();
  });

  test('The stub probe and boundary measurement are bounded, preselected and reversible, with the gate state shown before release.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Tool commit', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no stub probe or boundary measurement in the farm, so nothing is bounded, preselected or reversible - and the boundary that does exist is measured from the current build, not the run\'s recorded surface; I-2 (Info): the live measurement compares providerVisibleTools() with exportToolSchemas()',
    );
    const probe = office.getByRole('region', { name: 'Stub probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/discard|restore/i)).toBeVisible();
    await expect(probe.getByText(/gate state/i)).toBeVisible();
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
      'gap: no V9 probe exists to open; the desk is measured and scanned as it stands',
    );
    const probe = office.getByRole('region', { name: 'Stub probe' });
    await expect(probe).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await probe.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every probe control is at least 44 px').toEqual([]);
  });

  test('A test submits `declaredToolsOnly: true` alone and asserts V9 rejects it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no V9 record submission surface, so the stub claim cannot be submitted or rejected in the farm; I-1 (Info): the engine would reject it - the supplied boolean is ignored and measurement is the only path',
    );
    const probe = office.getByRole('region', { name: 'Stub probe' });
    await expect(probe).toBeVisible();
    const submit = probe.getByRole('button', { name: /submit/i });
    await expect(submit).toBeVisible({ timeout: 2_000 });
    await submit.click();
    await expect(probe.getByText(/rejected/i)).toBeVisible();
  });
});
