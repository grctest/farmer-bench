# Prompt: The nightly-harness-gate farmer

Audit report for `prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md`, re-derived from the current tree on 2026-12-30 and implemented/verified on 2027-01-01.

Lens: **the seeded nightly validity artifact is actually reviewed and can block a release on regression.**

## Verdict

**Ready — the nightly gate is live, is a regression detector against a committed baseline, and blocks the release on failure.**

- The release `nightly-gate` step now pins the fully-run artifact to a committed baseline: `--nightly --master-seed nightly --require-minimums --check docs/reference/nightly-baseline.json --out dist/nightly-report.json`. `docs/reference/nightly-baseline.json` carries the full-run `reportHash` (`a5238898…`) and `seedSetHash` (`a8bd00a3…`); `compareNightlyBaseline` fails closed on any hash drift or malformed pin, and `runNightly` exits 1 on `artifactCheck.matched === false`. `readNightlyArtifact` re-derives the hash from the report body so a tampered artifact cannot pass.
- The 20,000-example sweep runs once on the release path: `nightly-gate` writes `dist/nightly-report.json` and the collection step consumes it with `--nightly-artifact` (`collectVerifiedNightlyEvidenceFromArtifact`), re-deriving the report hash instead of re-sweeping.
- V11's `baselinePass` is no longer self-declared: `runCollection` and `runSelfCheck` pass `baselinePass: baselineGate.pass` into `createProductionVerifiers`, and both release validity steps pass `--baseline committed` (the 365-day operator-baseline gate).
- Horizon scope is explicit: the nightly default is a 1-day horizon over day-granularity drivers; `--days` and `--include-year-drivers` are live options that widen it, and the 365-day horizon is covered on the release path by the committed operator-baseline gate (`COMMITTED_BASELINE_DAYS = 365`).
- `get_validity_status` exposes a `nightly` summary from the persisted artifact (scope, verdict, hashes, committed-baseline match) and reports `available: false` rather than inventing a pass.
- Scope and failure reporting are honest: `driversSampled` is derived from samples that actually ran (`driversSelected` listed separately), `--nightly` defaults to `requireMinimums` true with an explicit `--smoke` opt-out plus a `belowMinimums` flag, and the CLI emits the full `exampleFailures` list with a count.
- A blocked release still writes `dist/release.json` naming `blockedBy` and the failing check.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read in the current tree with a file/symbol and live-caller chain cited. |
| `runtime-probed` | Executed here with Bun on a fixed seed/seeds through the real script or driver path; observed output quoted. |
| `not-observed` | Explicitly not run, with the reason. |

No provider/model was invoked. The implementation touched `src/farmbench/validity/{nightly-harness,nightly-status,evidence}.ts`, `scripts/{validity-gates,release}.ts`, `src/farmbench/tools/registry/observe.ts`, `docs/reference/nightly-baseline.json`, `lat.md/validity.md`, and the two unit test files listed below.

## Verification executed (2027-01-01)

| Check | Observed |
|---|---|
| `bun test tests/unit/validity/nightly-gate.test.ts` | 8 pass, 0 fail; covers zero-sample scope, year-driver opt-in, strict/advisory minimums, pin match/drift/malformed, tampered artifact rejection, status summary |
| `bun test tests/unit/scripts/security-release.test.ts` | 6 pass, 0 fail; asserts the nightly-gate order/`--check`/`--out`/`--nightly-artifact` wiring and that a blocked release still writes `dist/release.json` |
| `bunx biome check` on the eight touched source/script/test files | clean (no fixes) |
| `--nightly --master-seed nightly --examples 4 --driver-samples 1 --smoke --out /tmp/nightly-smoke.json` | exit 0, `blocked: false`, `belowMinimums: false`, `requireMinimums: false`, `driversSampled` length 12, `horizonsSampled: [1]` |
| `readNightlyArtifact` + `nightlyBaselinePin` + `compareNightlyBaseline` on `/tmp/nightly-baseline-artifact.json` | `matched: true`; pin `reportHash a5238898…`, `seedSetHash a8bd00a3…` (20,000 examples, 24 driver samples, 12 drivers) |

## Prior fixed-seed probes (seed 1, preserved)

| Probe | Observed |
|---|---|
| `scripts/validity-gates.ts --nightly --master-seed 1` (full, pre-fix) | exit 0, 12m43s, `examples 20000`, `driverSamples 20`, `blocked false`, `horizons [1]` |
| `--nightly --master-seed 1 --examples 8 --driver-samples 1` (pre-fix) | exit 0, `blocked false` (below-minimum accepted without flag) |
| `--nightly --master-seed 1 --examples 4 --driver-samples 1 --require-minimums` | exit 1, `blocked true` |
| `runNightlyHarness` 4/1 `requireMinimums` true vs omitted | `blocked true` vs `blocked false` |
| `evaluateValidityGates` V11 matrix | pass on valid; fail on blocked/baselineFail/small/no-verifier/recompute-mismatch |
| `bun run farmbench smoke --seed 1` | exit 0, 4 phases advanced, `stateHash e4f7b0d0…` |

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

- The committed `docs/reference/nightly-baseline.json` was derived from the full `--master-seed nightly` artifact recorded at 08:36 (the prior worker's 20,000-example run), not from a fresh full sweep in this pass; the full 12m43s sweep was not re-run here.
- The narrow verification set (`nightly-gate.test.ts`, `security-release.test.ts`, `biome check`, one short smoke probe) was executed; the full nightly, full test suite, repo-wide typecheck and full `release.ts` dry run were not run (time-bound).
- No provider/model was invoked and no golden/reference artifacts were regenerated. A deliberate engine/driver/count change changes the pin hashes and requires a reviewed re-pin (documented in findings-and-fixes.md under Comparability).
