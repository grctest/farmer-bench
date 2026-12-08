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

## Enhancement pass

Re-read the prompt (`prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md`) and
the named `lat.md` docs, then re-derived each finding from current source with read/grep only.
No run, no `bun test`, no lat CLI (runtime not re-probed: seed 42, current ruleset, "standard
diversified farm", 365 days).

Re-verified (source-verified):

- Index owners: `HEAT_DANGER_THI = 80`, `COLD_DANGER_WINDCHILL_C = -12`, `heatStressIndex`,
  `heatStressThresholdForHumidity`, `heatStressDanger`, `coldStressIndex`, `stressIsDangerous`
  all still in `livestock-depth.ts:255-305`.
- Runtime callers: cold branch only in `livestock-tick.ts:245`, `observe-views.ts:2569` and
  `tools/registry/foundation.ts:557`; the heat branch is test-only
  (`tests/unit/engine/w6-livestock-environment.test.ts:45-46`). M2 confirmed.
- Per-herd delivery: `observe-views.ts:2551-2574`; tool mirror `foundation.ts:540-564`. M1/L3
  core confirmed.
- Wind-chill penalty and 0.01 cap: `livestock-tick.ts:244-252`; runs on every phase (no gate),
  notice Night-only at `:303-315`. L1 corrected.
- Breeding heat consequence: `thiConceptionPenalty` (`livestock-breeding.ts:353-359`, used at
  `:379`).

New finding:

- NEW-01: `HEAT_BANDS.heatDangerThi = 80` (`livestock-ration.ts:852`) has no reader.

Queries used: `stressIsDangerous\(|heatStressDanger\(|coldStressIndex\(|heatStressIndex\(`;
`thiConceptionPenalty`; `heatDangerThi`; `thermalReserveForHerd`; `advanceHerdForTick`;
`HEAT_BANDS`.

Evidence-class summary: all enhancement claims are source-verified with file:line; no runtime
consequence was measured.
