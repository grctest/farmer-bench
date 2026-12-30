# Prompt: The nightly-harness-gate farmer

Audit report for `prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md`, re-derived from the current tree on 2026-12-30.

Lens: **the seeded nightly validity artifact is actually reviewed and can block a release on regression.**

## Verdict

**Not ready — the nightly gate is live and blocks on hard failures, but it is not a regression detector: there is no committed-baseline comparison, V11's `baselinePass` is self-declared on the release path, the 365-day horizon is never sampled, and the release runs the sweep twice with an observability gap on the blocked path.**

- `bun run scripts/validity-gates.ts --nightly --master-seed 1` really ran 20,000 examples and 20 driver samples (10 day-drivers × 2 seeds) in 12m43s and exited 0 with `blocked: false`, `reportHash: ff304cc9…`, `seedSetHash: 792c4e6b…`, `horizonsSampled: [1]`, `yearDriversIncluded: false`.
- `RELEASE_COMMANDS` includes a real `nightly-gate` step (`--nightly --require-minimums --out dist/nightly-report.json`), and `runReleaseWorkflow` stops on its nonzero exit (`blockedBy: "nightly-gate"`). A below-minimum probe with `--require-minimums` returned `blocked: true` and exit 1.
- `buildNightlyArtifact` is live (called by `scripts/validity-gates.ts:207`) and produces a `schemaVersion: 1` content-hashed artifact; `--check` rejects a mismatched artifact (probed, exit 1). But **no committed nightly baseline exists** (`dist/` is gitignored) and the release step never passes `--check`; the artifact is write-only across runs.
- V11 (`evaluateNightly`) is emitted via the collection verifier and is required by the strict publication profile, but `collectVerifiedNightlyEvidence` sets `baselinePass` from the nightly report itself and `runCollection` does not pass its recomputed `--baseline committed` verdict into `createProductionVerifiers`.
- The nightly gate only samples day-granularity drivers for 1 day (`includeYearDrivers` has zero live callers), so the 365-day scored season is not covered.
- The release path executes the full nightly twice: inside `validity-gates --collect` (`collectHarnessEvidence: true`) and again in the dedicated `nightly-gate` step. If the embedded run blocks, the dedicated artifact is never written and `dist/release.json` is not written.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read in the current tree with a file/symbol and live-caller chain cited. |
| `runtime-probed` | Executed here with Bun on a fixed seed/seeds through the real script or driver path; observed output quoted. |
| `not-observed` | Explicitly not run, with the reason. |

No provider/model was invoked; no `src/`, test, catalog, config or `lat.md/` file was modified.

## Fixed-seed probes executed (all seed 1)

| Probe | Observed |
|---|---|
| `scripts/validity-gates.ts --nightly --master-seed 1` (full) | exit 0, 12m43s, `examples 20000`, `driverSamples 20`, `blocked false`, `reportHash ff304cc9…`, `seedSetHash 792c4e6b…`, `horizons [1]` |
| `--nightly --master-seed 1 --examples 8 --driver-samples 1` | exit 0, `blocked false` (below-minimum accepted without flag) |
| `--nightly --master-seed 1 --examples 4 --driver-samples 1 --require-minimums` | exit 1, `blocked true` |
| `runNightlyHarness` 4/1 `requireMinimums` true vs omitted | `blocked true` vs `blocked false` |
| `--nightly --examples 0 --driver-samples 0 --check /tmp/bogus.json` | exit 1, `artifactCheck.matched false` |
| `buildNightlyArtifact` on original vs `blocked`-flipped report | `reportHash` differs (`436af6c7…` vs `b5caf051…`), `schemaVersion 1` |
| `evaluateValidityGates` V11 matrix | pass on valid; fail on blocked/baselineFail/small/no-verifier/recompute-mismatch |
| `bun run farmbench smoke --seed 1` | exit 0, 4 phases advanced, `stateHash e4f7b0d0…` |
| `bun test tests/unit/scripts/security-release.test.ts -t "release workflow includes"` | 1 pass |

## Report contents

- [verification.md](verification.md) — anchor/live-caller inventory and probe log
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and symbol-level fixes
- [01-orientation.md](01-orientation.md)
- [02-harness-invocation.md](02-harness-invocation.md)
- [03-blocking-report.md](03-blocking-report.md)
- [04-regression-probe.md](04-regression-probe.md)
- [05-artifact-wrapping.md](05-artifact-wrapping.md)
- [06-baseline-gate.md](06-baseline-gate.md)
- [07-release-wiring.md](07-release-wiring.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method notes

- Full nightly defaults were used once on `--master-seed 1`; the smaller probes use the same master seed.
- A model-driven 365-day season was not run (no provider authorization); the public CLI smoke `bun run farmbench smoke --seed 1` was run and passed (4 phases, exit 0).
- The 365-day operator-baseline recompute and a full `release.ts` dry run were not executed (each is tens of minutes to hours in this environment); that is recorded as `not-observed` rather than guessed.
- Prior report files were overwritten; no `prior/` or `probes/` folder existed in this directory.
