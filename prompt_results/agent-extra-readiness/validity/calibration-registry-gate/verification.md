# Verification

Implementation re-verification (2027-01-01) is appended at the end; the original 2026-12-29 table is preserved.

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

## Implementation re-verification (2027-01-01)

Commands run and results (targeted only; the tree moved after the audit, so the current catalog has 98 bands and 243 estimate-source claims):

| Command | Exit | Result |
|---|---|---|
| `bun test tests/unit/scripts/calibration-report.test.ts` | 0 | 9 pass, 0 fail |
| `bun test tests/unit/validity/calibration.test.ts` | 0 | 10 pass, 0 fail |
| `bun test tests/unit/engine/calibration-metadata.test.ts` | 0 | 3 pass, 0 fail |
| `bun test tests/unit/validity/validity-gates.test.ts -t "V8"` | 0 | 2 pass, 0 fail |
| `bun test tests/unit/validity/validity-gates.test.ts -t "requireAllGates"` | 0 | 1 pass, 0 fail |
| `bun test tests/unit/validity/release-verifiers.test.ts -t "requires verifiers to publish"` | 0 | 1 pass, 0 fail |
| `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts -t "mandatory"` | 0 | 4 pass, 0 fail |
| `bun test tests/unit/validity/g2-integration.test.ts -t "automated evidence collection"` | 1 | pre-existing failure: expected missing gates `[V1,V2,V3,V4,V5,V8]`, current collector also returns `V6,V7,V9,V13`; unrelated to this work |
| `bun test tests/unit/validity/recompute.test.ts` | timeout 124 | calibration/waiver section: 8 pass, 0 fail; later unrelated heavy tests did not finish in 90 s |
| `bun test tests/unit/validity/validity-gates.test.ts` (whole file) | timeout 124 | first heavy test did not finish in 90 s; the V8/requireAllGates tests were run individually above |
| `bunx biome check <10 touched files>` | 0 | 0 errors, 2 pre-existing `noConsole` warnings in `calibration-report.test.ts` |
| `lat check` | 1 | 309 pre-existing errors (missing test sections/overlong leading paragraphs); none reference the edited calibration sections or links |
| `bun run types` | timeout 124 | no diagnostics before the 150 s timeout (environment-limited) |
| `bunx tsc --noEmit -p <scoped tsconfig>` | timeout 124 | no diagnostics before the 150 s timeout (environment-limited) |
| `bun run scripts/calibration-report.ts` | 1 | `status: blocked`, `agreement: both-blocked`, 704 release blockers; expected fail-closed |
| `bun -e runCalibrationReport(['--evidence-out', path])` | 1 | writes artifact; `parseCalibrationEvidence` returns 98 metrics plus `registryGate: {ok:false,status:'blocked'}`, `agreement: 'both-blocked'`; V8 `pass: false` (`calibration registry gate is blocked; calibration gates disagree: both-blocked`) |
| synthetic 98 in-band metrics + registry ok/both-pass | — | V8 `pass: true` |
| synthetic 98 in-band metrics + registry blocked/registry-blocked | — | V8 `pass: false` |
| claim join probe | — | `waterlogging-wfps-threshold` → `waterlogging-onset`; `flowering-heat-threshold-c` → `flowering-heat-onset`; no shared-testId last-wins misattribution |

Files changed: `scripts/release.ts`, `scripts/calibration-report.ts`, `scripts/validity-gates.ts`, `src/farmbench/validity/calibration.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/evidence.ts`, `tests/unit/scripts/calibration-report.test.ts`, `tests/unit/validity/calibration.test.ts`, `tests/unit/validity/validity-gates.test.ts`, `tests/unit/engine/calibration-metadata.test.ts`, `lat.md/engine-support.md`, `lat.md/validity.md`, `lat.md/scripts-and-tooling.md`.

No golden/reference artifacts were regenerated; the changed V8 evidence shape adds `registryGate`/`agreement` fields to artifacts emitted by `calibration:report --evidence-out`, so existing generated `dist/` artifacts are stale by construction and will be refreshed by the next release run.
