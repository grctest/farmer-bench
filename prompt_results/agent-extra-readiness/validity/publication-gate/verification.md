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

