import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Realism performance parity gate - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Realism parity card, the
 * run report's Performance section, and the realism entry on the release
 * panel.
 *
 * Analysis (Partially supported): the season recap surfaces the engine's
 * sharded-parity notice and the run details show a raw ruleset id, but the
 * ruleset hash/NAV comparison, worker-mode equivalence, budget cases and
 * profile artifact have no dashboard projection; the bench artifacts sit
 * unserved on disk.
 *
 * Results (prompt_results/agent-extra-readiness/validity/realism-performance-parity-gate-farmer):
 * overall Fail; sharded night-close parity is unsound when shard boundaries do
 * not align to layers, and no realism-enabled workload or standard-vs-realism
 * gate exists; findings 1 high, 2 medium, 1 low, 1 info.
 */
const prompt = loadPrompt('extra-prompts/validity/17-realism-performance-parity-gate-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The standard hash and opening/final NAV are identical with and without realism.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dashboard route serves a parity profile - RulesetParity carries both NAV pairs and both hash flags, but nothing renders them side by side; M-1 (Medium): no automated standard-vs-realism hash/NAV parity gate exists, and SPATIAL_DEFAULTS.zonesEnabled/gridEnabled are read by no system assembly',
    );
    const parity = office.getByRole('region', { name: 'Parity card' });
    await expect(parity).toBeVisible();
    await expect(parity.getByText(/standard hash/i)).toBeVisible();
    await expect(parity.getByText(/realism hash/i)).toBeVisible();
    await expect(parity.getByText(/opening NAV/i)).toBeVisible();
    await expect(parity.getByText(/final NAV/i)).toBeVisible();
    await expect(parity.getByText(/identical/i).first()).toBeVisible();
    await expect(parity.getByText(/zones/i)).toBeVisible();
    await expect(parity.getByText(/grid/i)).toBeVisible();
  });

  test('`workers: 0` and `workers: 1` produce bit-identical state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no worker-equivalence panel shows the two state hashes or a bit-identical verdict - the 4-shard vs sync parity runs inside the engine, and worker modes are undocumented on screen; H-1 (High): planGridShards splits raw array length without knowing layers while gridShardSum strides by layers, so a non-layer-aligned shard boundary double-counts and skips cells even though the parity artifact says bitIdentical: true (its input fixes layers: 1)',
    );
    const workers = office.getByRole('region', { name: 'Worker equivalence' });
    await expect(workers).toBeVisible();
    await expect(workers.getByText(/workers: 0/i)).toBeVisible();
    await expect(workers.getByText(/workers: 1/i)).toBeVisible();
    await expect(workers.getByText(/bit-identical/i).first()).toBeVisible();
    await expect(workers.getByText(/layers/i)).toBeVisible();
    await expect(workers.getByText(/non-divisible/i)).toBeVisible();
  });

  test('Every labelled realism case has a budget and baseline, and unlabelled cases are shown as skipped rather than invented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no case table exists - the only bench case is the unlabelled full-year single mode in realism/bench/bench.json, so "skipped - no label" cannot even be demonstrated from real data; M-2 (Medium): no realism-specific performance label or budget exists, and the strict comparison has no caller',
    );
    const table = office.getByRole('region', { name: 'Case table' });
    await expect(table).toBeVisible();
    await expect(table.getByText(/budget/i).first()).toBeVisible();
    await expect(table.getByText(/p95/i).first()).toBeVisible();
    await expect(table.getByText(/skipped - no label/i)).toBeVisible();
  });

  test('A regression is flagged when realism domains activate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no regression panel ties a crossed budget or baseline to active realism domains - comparePerformanceProfile has no surface; M-2 (Medium): realism activation is not part of any measured workload, so a realism-caused regression is indistinguishable from noise; H-1: the parity comparison passes a wrong implementation',
    );
    const regression = office.getByRole('region', { name: 'Regression panel' });
    await expect(regression).toBeVisible();
    await expect(regression.getByText(/realism domains active/i)).toBeVisible();
    await expect(regression.getByText(/regressed|flagged/i).first()).toBeVisible();
  });

  test('The profile artifact carries platform/CPU metadata, before/after p95 and a hash-parity proof.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no profile artifact is served - PerformanceProfile and its machine metadata sit unserved, with no platform/CPU row, no before/after p95 pairing and no attached hash-parity proof; I-1 (Info): the artifact shape is otherwise complete (platform, node, CPU model, load average, warmup/sample counts, p50/p95/max and parity digests) - the defect is the workload and the parity invariant',
    );
    const artifact = office.getByRole('region', { name: 'Profile artifact' });
    await expect(artifact).toBeVisible();
    await expect(artifact.getByText(/platform/i)).toBeVisible();
    await expect(artifact.getByText(/CPU/i)).toBeVisible();
    await expect(artifact.getByText(/before/i)).toBeVisible();
    await expect(artifact.getByText(/after/i)).toBeVisible();
    await expect(artifact.getByText(/hash-parity proof/i)).toBeVisible();
  });

  test('A budget that passes only with a constraint disabled is reported as a finding, never as success.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: no silent-success banner or case row exists - the profile has no constraint-on/off field to compare, so a budget passing by dropping a constraint cannot be reported at all; H-1 (High): the sharded optimization is exactly such a silent success - it drops the layer-alignment constraint while reporting bitIdentical: true',
    );
    const banner = office.getByRole('region', {
      name: 'Silent-success banner',
    });
    await expect(banner).toBeVisible();
    await expect(
      banner.getByText(/passes with a constraint disabled/i),
    ).toBeVisible();
    await expect(banner.getByText(/finding/i)).toBeVisible();
  });

  test('No raw ruleset id, hash or JSON appears without a plain name; `standard` and `realism_v1` are explained on first use.', async ({
    page,
  }) => {
    await startFarm(page);
    // The HUD's Run details already print the raw ruleset id with no
    // explanation.
    await page.getByText('Run details').click();
    const raw = page.getByText(/^realism_v1/);
    await expect(raw).toBeVisible();
    test.fail(
      true,
      'gap: the ruleset badge is a raw realism_v1 string and provenance hard-codes the same id - "standard" is a projection, not a saved run, and neither name is explained on first use',
    );
    await noEngineIds(page);
    await expect(page.getByText(/standard/).first()).toBeVisible();
  });

  test('NAV values carry currency and unit, p95 is in milliseconds, and every comparison control is bounded and defaulted to the current run.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no NAV or p95 comparison rows exist with their units, and no comparison control is bounded and defaulted - two budget languages coexist (50 ms engine budget, 500 ms provisional tick budget, x1.25 baseline) with no reconciliation; M-2 (Medium): the committed tick p95 is 6265 ms against a 50 ms engine budget, and no realism case is labelled',
    );
    const parity = office.getByRole('region', { name: 'Parity card' });
    await expect(parity).toBeVisible();
    await expect(parity.getByText(/\$\d/).first()).toBeVisible();
    await expect(parity.getByText(/\d+\s*ms/).first()).toBeVisible();
    await expect(parity.getByRole('combobox').first()).toHaveValue(/.+/);
  });

  test('The parity card shows hash and NAV side by side before release, and the receipt keeps both after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no parity card or receipt exists to show both hashes and both NAV values before and after a release - hash parity and NAV parity are never shown side by side; M-1 (Medium): no gate compares standard versus realism, so a matching NAV can hide a changed hash',
    );
    const parity = office.getByRole('region', { name: 'Parity card' });
    await expect(parity).toBeVisible();
    await expect(parity.getByText(/receipt/i)).toBeVisible();
    await expect(parity.getByText(/hash/i).first()).toBeVisible();
    await expect(parity.getByText(/NAV/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the artifact panel open.', async ({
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
      'gap: no artifact panel exists to open; the desk is measured and scanned as it stands',
    );
    const artifact = office.getByRole('region', { name: 'Profile artifact' });
    await expect(artifact).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await artifact.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every comparison control is at least 44 px').toEqual([]);
  });

  test('A test flips one realism domain and asserts a hash change is reported even when NAV matches.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no realism toggle, no hash pair and no parity report to distinguish a changed hash from a matching NAV; H-1 (High): the sharded parity proof is unsound for layer counts that do not divide shard boundaries, and M-1 means no ruleset-parity gate would catch it',
    );
    const parity = office.getByRole('region', { name: 'Parity card' });
    await expect(parity).toBeVisible();
    await expect(parity.getByText(/changed/i).first()).toBeVisible();
    await expect(parity.getByText(/NAV identical/i)).toBeVisible();
  });
});
