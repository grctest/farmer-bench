# Stage 7 — Release wiring

**Question.** Is any performance/calibration failure part of `validityReleaseReport` or `scripts/release.ts#runReleaseWorkflow`?

## Code trace

`scripts/release.ts#RELEASE_COMMANDS` (lines 28-41) is exactly:

```
release-metadata   bun scripts/release-check.ts
security           bun scripts/check-security.ts
types              bun run types
lint               bun run lint
architecture       bun run arch
catalog            bun run catalog
golden             bun test tests/golden
cli-help           bun run farmbench -- --help
smoke              bun run farmbench smoke --seed 1
```

There is **no** `validity:gates`, no `--self-check`, no `calibration:report`, and no performance command. `runReleaseWorkflow` (44-82) executes this list and sets `ok = results.length === RELEASE_COMMANDS.length && results.every(exitCode === 0)`. `package.json#check` (line 15) likewise omits `validity:gates` and `calibration:report`.

`validityReleaseReport` (`src/farmbench/validity/gates.ts:238-246`) publishes on `results.every(result => result.pass)` where `results = evaluateValidityGates(evidence)`; `ValidityGateId` (lines 15-24) is only `V1`…`V9`, and `ValidityEvidence` (148-161) has only `v1`…`v9`. There is no performance/calibration-acceptance field in the evidence type; V8 is calibration *metrics*, not the acceptance gate object (stage 6).

`scripts/validity-gates.ts#runSelfCheck` (150-194) computes `performance` (line 173) and `release` (line 175) **independently**: `performance.pass` only affects the script's `pass` field (186-192), while `release.publishable` comes from `evidence` that lacks performance. `--self-check` is an operator diagnostic, not a release step.

## Probe evidence

- Self-check: `pass=true` yet `release.publishable=false` (V1–V5 and V8 missing evidence) — the two signals are already decoupled.
- With the inflated p95 breach (`comparePerformanceProfile.pass=false`), `validityReleaseReport` output is byte-for-byte structurally unchanged, with no perf gate id (stage 5).
- `RELEASE_COMMANDS` grep: zero occurrences of `performance`, `calibration`, `validity:gates`, or `self-check` (file/symbol chain, `scripts/release.ts:28-41`).

## Broken / missing for an agent

A farmer can breach every budget and baseline, and `bun run release` will still report `ok:true` (provided the nine listed checks pass) and write `dist/release.json` with all-zero exit codes. Performance/calibration cannot block the release decision.

## Fix

- Add a release step in `scripts/release.ts#RELEASE_COMMANDS`, e.g.
  `{name:'validity-performance', command:['bun','run','validity:gates','--','--self-check']}`
  (or a dedicated `--release` mode that also collects V1–V9 evidence), and keep the fail-fast loop at lines 64-69.
- Make `validityReleaseReport` actually depend on performance/calibration via the `v10`/`v8.acceptanceGate` evidence additions in stages 3, 4, and 6, so the new step is meaningful.
- Add `bun run validity:gates` and `bun run calibration:report` to `package.json#check` so the aggregate `bun run check` cannot pass with a breached budget.
- Add an injectable-runner test in `tests/unit/scripts/...` asserting that a simulated nonzero `validity-performance` exit makes `runReleaseWorkflow().ok === false` and stops the loop.
