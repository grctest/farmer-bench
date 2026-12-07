# Verification

## Method

- Read the brief-named docs (`lat.md/livestock-systems.md`, `lat.md/weather.md`, `lat.md/information-programs.md`, tool-domain/catalog docs) plus the root `README.md`; excluded tests/plans/deferred.
- Traced each stage against source with scoped `grep`/`glob` and targeted `read` in `src/farmbench/engine` and `src/farmbench/tools`.
- No code was modified.

## Evidence checked

| Claim | Evidence |
| --- | --- |
| Index helpers exist and are live | `src/farmbench/engine/livestock-depth.ts#heatStressIndex`, `#coldStressIndex`, `#stressIsDangerous`; callers in `livestock-tick.ts`, `livestock-breeding.ts`, `observe-views.ts`, `tools/registry/foundation.ts` |
| Observation delivers indices | `src/farmbench/engine/observe-views.ts` thermal block; `HerdObservation` fields in `observe.ts` |
| Cold danger drives a penalty | `src/farmbench/engine/livestock-tick.ts` (wind-chill block, shelter relief) |
| Heat danger path | `src/farmbench/engine/livestock-depth.ts#heatStressDanger`; no `stressIsDangerous(...,'heat')` caller |
| Thresholds | `HEAT_DANGER_THI = 80`, `COLD_DANGER_WINDCHILL_C = -12` in `livestock-depth.ts` |
| Response actions | `src/farmbench/tools/livestock/registry-livestock.ts` (`shelter`, `microclimate`, `water`) |

## Not verified (requires execution)

`bash` is disallowed in this run, so no 365-day fixed-seed run was executed and no head/health/NAV deltas were measured. The stage-7 comparison is a reasoned test plan.

## Confidence

High for wiring and delivery. Medium for the heat-vs-cold consequence asymmetry, which follows from the source paths but was not measured.
