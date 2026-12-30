# Verification

Re-verification on 2026-12-29 against the current `src/`, `scripts/` and `lat.md/` tree, with runtime probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller found |
|---|---|---|---|---|
| `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate` | yes | yes | yes | `scripts/calibration-report.ts:41,1349`; tests |
| `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` | yes | yes | yes | `scripts/calibration-report.ts:37,1348`; tests |
| `src/farmbench/engine/calibration-registry.ts#CalibrationClaim` | yes | yes | yes | `scripts/calibration-report.ts:139`; tests |
| `scripts/calibration-report.ts#buildCalibrationRelease` | yes | yes | yes | `scripts/calibration-report.ts:1494`; tests |
| `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` | yes | yes | yes | `scripts/calibration-report.ts:1369`; tests |
| `src/farmbench/validity/gates.ts#evaluateCalibration` | yes | yes | no (internal) | `evaluateValidityGates` (651) |
| `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` | yes | yes | yes | `scripts/validity-gates.ts:16,631`; tests |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | many (`runner/play.ts`, `validity/performance.ts`, runner) |
| `scripts/calibration-report.ts#calibrationGateAgreement` | yes | yes | yes | `scripts/calibration-report.ts:1443`; tests |

## Source files cited

- `src/farmbench/engine/calibration-registry.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `scripts/calibration-report.ts` — present
- `scripts/release.ts` — present
- `scripts/validity-gates.ts` — present
- `src/farmbench/validity/calibration.ts` — present
- `src/farmbench/validity/gates.ts` — present
- `src/farmbench/validity/evidence.ts` — present
- `src/farmbench/validity/publish-gate.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/engine-support.md#Rules and calibration` | yes |
| `lat.md/validity.md#Calibration and performance` | yes |

## Runtime probes executed (2026-12-29)

| Command / harness | Exit/result |
|---|---|
| `bun run scripts/calibration-report.ts` | exit 1; `status: blocked`, `agreement: both-blocked`, 600 blockers |
| `bun run scripts/calibration-report.ts --report-only` | exit 0 |
| `bun run scripts/calibration-report.ts --accept-provisional` | exit 1; 238 hard blockers |
| `bun run scripts/calibration-report.ts --report-only --evidence-out /tmp/v8-ev.json` (**release.ts command**) | exit 1; throws `--report-only is for console inspection and cannot write --evidence-out evidence`; no file written |
| `/tmp/probe-calibration-registry-gate.ts` | 357 claims; build report blocked (592); gate blocked; acceptance blocked; parse drops `registryGate`/`agreement` |
| `/tmp/probe2.ts` | duplicate band `testId`s (17); 3 mis-attributed `claimBandFailures`; synthetic 90/90 in-band → V8 `pass:true` while registry `blocked` |
| `/tmp/probe3.ts` | ambiguous claim→band testIds; no band `sourceId` matches a source-register constant id |
| `/tmp/list-tools.ts` | 526 tools, 0 calibration band/registry/release tools |
| `bun run farmbench smoke --seed 1` | completed; no calibration fields; `stateHash e4f7b0…` |
| `bun run farmbench season --provider mock --model mock --seed 1 --runs 1 --days 1 --data-dir /tmp/fb-data --allow-small-sample` | manifest has no calibration fields; report failed on unrelated `/score/opening` schema check |
| `bun run farmbench run --seed 1 --driver noop_loop --years 1 --execution-path direct` | not completed in 240 s budget (SIGTERM) — no calibration claim was derived; season manifest probe is the evidence for the schema question |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Zero-caller anchors: 0 (previous `calibrationReleaseGate` finding is stale)
- Unexported anchors: 1 (`evaluateCalibration`, intentional internal)
- lat.md references unresolved: 0
- Runtime-probed findings: 8 (F-01…F-08 in `findings-and-fixes.md`)
- No source, catalog, config or `lat.md/` file was modified.
