# Stage 4 - Regression probe

Lower the sample counts or tamper with a driver; does `blocked` flip and does the script exit
non-zero?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `--examples`, `--driver-samples`, `--require-minimums` (`validity-gates.ts:182-194`). |
| Registration/availability | Parsed by `countOption`; passed into `runNightlyHarness`. |
| Handler | `belowMinimums` when `requireMinimums` and counts are under the published minimums (`nightly-harness.ts:331-338`). |
| Engine mutation | None. |
| Scheduler/Night caller | Release nightly step passes `--require-minimums` (`release.ts:178`). |
| Persisted state/invariants | `blocked` in artifact. |
| Observation/alert | `return report.blocked || artifactCheck?.matched === false ? 1 : 0` (`validity-gates.ts:271`). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/validity/nightly-harness.ts#runNightlyHarness`; `scripts/validity-gates.ts#runNightly` |
| Evidence class | source-verified |

## Trace

Reducing `--examples`/`--driver-samples` flips `blocked` only when `--require-minimums` is
passed; the release command does pass it. A tampered driver shows up as a non-deterministic
or out-of-band driver sample. However, the *regression* notion is only "does the current run
pass its invariants"; the release step does not pass `--check`, so a change that keeps the run
passing but alters the sampled seed set is not detected as drift. Process exit code is
non-zero on `blocked`.

## Result

Partially functional. Finding NHG-02 (Medium).
