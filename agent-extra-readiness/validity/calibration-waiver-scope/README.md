# Calibration waiver scope — agent-extra readiness audit

**Lens:** deviation reviews cannot keep a calibration band green past their scope.
**Verdict:** scope enforcement is *partly* live. Band identity, observed range, expiry date and an explicit `reject` decision all fail closed, but the review's `sourceVersion` (and `sourceId`) are stored and never compared. A wrong-sourceVersion review keeps an out-of-band band green and flips the V8 publication gate to pass. The agent has no tool or observation that exposes bands or reviews, and no way to attach one.

## Method

- Read only the non-test `lat.md/**` docs plus root `README.md`, as required by the prompt (`lat.md/validity.md#Calibration and performance` is the governing contract).
- Ran `--seed 1` through the public CLI tool surface (`farmbench smoke`, `farmbench run --driver scripted_farm_year`) and published calibration functions (`evaluateCalibrationBands`, `calibrationAcceptanceGate`, `calibrationEvidence`, `deviationReviewFor`, `evaluateValidityGates`) with real code, not fabricated outputs.
- Traced live callers for every named symbol; a published helper with no caller is recorded as a finding.
- The workspace filesystem intermittently returned `EIO`, so probes were executed from a byte-verified copy of this workspace's `src/`, `scripts/`, catalog data and `node_modules` (`calibration.ts` in the copy is byte-identical to the workspace file). Raw probe outputs are in [`evidence/`](evidence/).

## Probe commands

```sh
bun run farmbench smoke --seed 1
bun run farmbench run --driver scripted_farm_year --seed 1
bun scripts/calibration-report.ts
bun probe-waiver.ts       # expired / wrong-range / wrong-sourceVersion variants
bun probe-waiver2.ts      # all four reviews present, one mutated at a time
bun probe-v8.ts           # V8 publication decision under each waiver variant
bun probe-dispatcher.ts   # seed 1 createRun -> createSession -> invokeTool('get_observation')
```

## Documents (one per operational stage)

1. [Stage 1 — Orientation](stage-1-orientation.md)
2. [Stage 2 — Band evaluation](stage-2-band-evaluation.md)
3. [Stage 3 — Deviation lookup](stage-3-deviation-lookup.md)
4. [Stage 4 — Scope validation](stage-4-scope-validation.md)
5. [Stage 5 — Expiry check](stage-5-expiry-check.md)
6. [Stage 6 — Waiver probe](stage-6-waiver-probe.md)
7. [Stage 7 — Acceptance gate](stage-7-acceptance-gate.md)
8. [Stage 8 — Evidence and settlement](stage-8-evidence-and-settlement.md)

[findings-and-fixes.md](findings-and-fixes.md) ranks every finding by severity and gives exact file/symbol fixes.

## Top findings

| Severity | Finding |
|---|---|
| Critical | `deviationReviewFor` ignores `sourceVersion` (and `sourceId`): a wrong-sourceVersion review keeps a band green and V8 passes (`evidence/waiver-probe2.json`, `evidence/v8-gate-probe.json`). |
| High | Release pins `asOf` to `CALIBRATION_REVIEW_AS_OF = '2026-11-14'`; expiry can never fire on the release path. |
| High | `calibration:report` is not part of `check` or `release-check` required scripts; V8 evidence is optional. The fail-closed gate does not automatically run on release. |
