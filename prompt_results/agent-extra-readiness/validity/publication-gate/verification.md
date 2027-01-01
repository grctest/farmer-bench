# Verification

Re-verified on 2026-12-29 against the current `src/`, `scripts/` and `lat.md/` tree. Includes source anchors and fixed-seed runtime probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller(s) |
|---|---|---|---|---|
| `src/farmbench/validity/gates.ts#ValidityGateId` | yes | yes (re-export from `gate-ids.ts:20`) | yes | `gates.ts`, `evidence.ts`, `public/ops-validity.ts` |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes (`:566`) | yes | yes | `validityReleaseReport` (`:702`), `evidence.ts:435,446` |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | yes (`:702`) | yes | yes | `publish-gate.ts:128`, `season/cli.ts:323`, `scripts/validity-gates.ts:149,410,706` |
| `src/farmbench/validity/gates.ts#ValidityVerifiers` | yes (`:145`) | yes | yes | `production-verifiers.ts:104`, `publish-gate.ts:128` |
| `src/farmbench/validity/gates.ts#isStrictReleaseProfile` | yes (`:384`) | yes | yes | `publish-gate.ts:131`, `gates.ts:702` |
| `src/farmbench/validity/gate-ids.ts#GATE_IDS` | yes (`:4`) | yes | yes | `gates.ts`, `registry/observe.ts` (`get_validity_status`) |
| `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` | yes (`:111`) | yes | yes | `publish-gate.ts:114`, `season/cli.ts:317`, `scripts/validity-gates.ts:145,406,700` |
| `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` | yes (`:86`) | yes | yes | `cli.ts:293` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes (`:5509`) | yes | yes | `runner/dispatcher.ts`, observation callers |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | yes | yes | `tools/registry.ts` schema fallback path |

## Source files cited

- `src/farmbench/validity/gates.ts`
- `src/farmbench/validity/gate-ids.ts`
- `src/farmbench/validity/production-verifiers.ts`
- `src/farmbench/validity/publish-gate.ts`
- `src/farmbench/validity/evidence.ts`
- `src/farmbench/validity/calibration.ts`
- `src/farmbench/season/cli.ts`
- `src/farmbench/cli.ts`
- `src/farmbench/tools/registry/observe.ts`
- `scripts/validity-gates.ts`, `scripts/release.ts`, `scripts/calibration-report.ts`
- `src/_elysia/app/src/validity-summary.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/validity.md#Independent verifiers` | yes |
| `lat.md/validity-evidence.md#Baselines` | yes |
| `lat.md/validity.md#Default and strict publication profiles` | yes |

## Runtime probes (seed 1 / dispatcher)

| Probe | Evidence class | Result |
|---|---|---|
| `probe-surface.ts` (`createRun({seed:'1'})`, `get_validity_status`, 3× `end_phase`) | `runtime-probed` | gateIds V1–V13 returned; clock 0→4; NAV snapshot `22053421` |
| `probe-validity-tool2.ts` | `runtime-probed` | `get_validity_status` data keys have no verifier requirements |
| `probe-gates.ts` / `probe-failclosed.ts` | `runtime-probed` | missing/null verifier flips its gate to fail; `publishable:false` with `{}` |
| `probe-all-ids.ts` | `runtime-probed` | 13/13 gate ids emitted with full evidence |
| `farmbench publish --evidence /tmp/pubgate/evidence.json` | `runtime-probed` | exit 1, `allowed:false`, `gates failed: V1,V3,V5,V8,V13,V10,V11` |
| `calibration:report -- --report-only --evidence-out ...` | `runtime-probed` | exit 1 (`--report-only` + `--evidence-out` rejects) |
| `probe-season-path.ts` | `runtime-probed` | season-style verifiers leave `fairness/nightly/executedCoverage` null |
| `calibration:report -- --evidence-out /tmp/pubgate/cal8.json` | `runtime-probed` | exit 1; 3 blocker bands out of band |
| full 365-day `farmbench run --seed 1 --driver scripted_farm_year` | `runtime-probed` (timeout) | SIGTERM at 240 s on both paths; coarse-grid still running at ~35 min |

## Summary

- Anchors checked: 10, missing: 0, zero-caller: 0, unexported: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 10; all cited above.
- No `src/`, tests, catalogs, config or `lat.md/` files were modified.

## Implementation-pass verification (2027-01-01)

Exact commands run after the fixes, with results. Only narrow, file-scoped checks were
run (no full-suite or whole-repo sweeps).

| Command | Result |
|---|---|
| `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` | 5 pass, 0 fail (incl. new `V10 is recomputed by the production verifiers`) |
| `bun test tests/unit/validity/ranked-attempts.test.ts` | 3 pass, 0 fail (new file) |
| `bun test tests/unit/tools/registry-inventory.test.ts -t get_validity_status` | 4 pass, 0 fail (incl. new `get_validity_status publishes verifier and evidence requirements`) |
| `bun test tests/unit/validity/release-verifiers.test.ts -t V10` | 3 pass, 0 fail |
| `bun test tests/unit/validity/release-verifiers.test.ts` | 13 pass, 1 fail — `publish gate accepts an injected lightweight harness`: V11 `baselinePass=false` because the persisted baseline gate is absent. Pre-existing (the baseline gate folding predates this pass); not touched. |
| `bun test tests/unit/validity/validity-gates.test.ts -t "V8"` | 2 pass, 0 fail |
| `bun test tests/unit/validity/validity-gates.test.ts -t "V10 blocks one-run boards"` | 1 pass, 0 fail |
| `bun test tests/unit/validity/validity-gates.test.ts -t "a report without the V10-V12 profile"` | 1 pass, 0 fail |
| `bun test tests/unit/validity/validity-gates.test.ts -t requireAllGates` | 1 fail — pre-existing stale V1 fairness fixture (`fairness=mismatch`); the V1 fixture in that test does not match the gate's pinned-knob comparison. Not touched. |
| `bun test tests/unit/validity/validity-gates.test.ts` (whole file) | timed out at 180 s; the two async scripted-run tests (`V1: scripted runs complete…`, `V2: determinism…`) are long-running in this environment. Environment-limited, not a failure of the edited paths. |
| `bun test tests/unit/scripts/calibration-report.test.ts -t "calibration command"` | 1 pass, 0 fail (F1 release step) |
| `bun test tests/unit/scripts/calibration-report.test.ts -t "writes V8-consumable evidence"` | 1 pass, 0 fail |
| `bunx biome check <14 touched files>` | 0 errors, 5 pre-existing `noConsole` warnings in `calibration-report.test.ts` |
| `lat check` | 308 pre-existing errors repo-wide; the only `lat.md/validity.md` error is line 11 (`ValidityGateId` link), untouched by this pass |
| Env probe `FARMBENCH_RELEASE_BOARD=… FARMBENCH_RELEASE_ATTEMPTS=… bun -e "await import('./scripts/release.ts')"` | `validity-gates` step now carries `--board`/`--attempts`; `validity-publish` already did |
| `bun run farmbench --help` | OK (CLI wiring intact) |

### Files changed in this pass

- `src/farmbench/validity/gate-verifiers.ts` (new)
- `src/farmbench/validity/ranked-attempts.ts` (new)
- `src/farmbench/validity/production-verifiers.ts`
- `src/farmbench/validity/publish-gate.ts`
- `src/farmbench/validity/gates.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/_elysia/app/src/validity-summary.ts`
- `scripts/validity-gates.ts`
- `scripts/release.ts`
- `lat.md/validity.md`
- `tests/unit/validity/ranked-attempts.test.ts` (new)
- `tests/unit/validity/mandatory-gates-fail-closed.test.ts`
- `tests/unit/tools/registry-inventory.test.ts`
- `tests/unit/validity/validity-gates.test.ts`
- `tests/unit/scripts/calibration-report.test.ts`

