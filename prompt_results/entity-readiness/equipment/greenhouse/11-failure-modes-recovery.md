# 11. Failure modes and recovery

## Failure matrix

| Failure | Rejection code | Non-destructive | Recovery path |
|---|---|---|---|
| Duplicate enable | `ALREADY_CONTAINED` (`greenhouse-climate.ts:120`) | yes (state unchanged) | use the existing seam, or `action=disable` then `action=enable` |
| Out-of-range setpoint | `VALIDATION_ERROR` (`:203-219`) | yes | re-issue with 2 ≤ C ≤ 40, 30 ≤ RH ≤ 95 |
| Controller fault | `CONTROLLER_FAULT` on set (`:196`) | yes | `manage_greenhouse action=service` (2,500 c) → `grow` resumes |
| Disease outbreak | no rejection; `greenhouseDiseaseFactor > 1` | — | vent, raise target, release beneficials, harvest before quality falls |
| Invalid beneficial release | `VALIDATION_ERROR` / `UNKNOWN_FIELD` / `NO_ACTIVE_CROP` / `INCOMPATIBLE_BENEFICIAL` / `PRECONDITION_FAILED` (duplicate, `DUPLICATE_RELEASE`) / `RECORD_CAP_EXCEEDED` / `ENABLING_TOOL_REQUIRED` | yes, rejected before `releaseBeneficials` is called | choose a crop-targeting species, enable the seam, wait a day |
| Flood-damaged structure | structure condition drops (`applyFloodAssetExposure`); `PROTECTED_STRUCTURE_FAILED` notice at ≤20 % | condition drop is destructive by design | `protect_assets_from_flood`, then construct → `repair_structure` |
| Double sale | `UNKNOWN_STRUCTURE` on the second `sell_structure` | yes | nothing to do |
| Double service | `ALREADY_SERVICED` | yes | wait for the next ordinal |
| Unpaid energy | `GREENHOUSE_ENERGY_UNPAID` notice | yes — the energy debit is skipped, not overdrawn | free cash or switch to a cheaper mode |
| No fault to service | `NO_FAULT` | yes | none |
| Structure at 100 % | `STRUCTURE_AT_FULL_CONDITION` | yes | none |
| Structure has no construct order | `PRECONDITION_FAILED` (with `enablingTool: start_work_order`) | yes | `start_work_order(operation=construct)` then `activate_work_order` |

## Invariants (`assertGreenhouseState`, `invariants-extra.ts:1252`)

- rejects a climate seam with no owning `protectedStructure`;
- bounds `mode`, `setpointC` (2..40), `humidityPct` (0..100),
  `targetHumidityPct` (30..95), `degreeHours ≥ 0`, `stickyCount` (0..40),
  `beneficialReleases` (0..6), `beneficialReleaseRecords.length ===
  beneficialReleases`, `lastServiceOrdinal ≥ 0`, fault kind/`untilDay`;
- `invariants-extra.ts:215-244` requires unique `protectedStructures` ids,
  each `id` present in `state.structures`, and 0..100 `conditionPct`;
- `invariants.ts:213` hooks the check into the hub, which runs on post-invoke
  state (`dispatcher.ts:1660`) and after every tick (`tick.ts:122`).

## Gaps

- The failure notice's enabling tool is not the actual first step (F-03).
- A heater fault cannot push a crop into a frost kill (F-04).

## Result

**Functional with gaps** (source-verified).
