# Stage 8 — Setbacks and environmental gates

## Scope

Verify `fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 on breach) is consumed at settlement, and that `fieldWaterBudgetView` is correctly treated as an advisory reader with a live caller.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Setback rule | `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` — exactly the three thresholds, returns `{breach, efficacyFactor: breach ? 0.7 : 1, warnings[]}`; throws on negative/non-finite mm | source-verified |
| Settlement consumption | `applyIrrigateCompletion` computes `setback = fieldWaterSetbackCheck(...)` and multiplies `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`, so a breach cuts delivered soil depth to 70% | source-verified |
| Order-time warning / escalation | `assertIrrigationOrderGates` calls the same check, attaches `warnings`/`setbackBreach`, records `community_complaint` after ≥3 prior breaching completed irrigations, and warns `setback_unknown:state_distances_required` when no distance is set | source-verified |
| Distance source | `#fieldSetbackDistancesFromFeatures`: `distanceToWaterM = flood_risk ? 8 : 60`; `distanceToWellM = home_yard ? 45 : 60`; `distanceToHouseM = home_yard ? 25 : 60`; `#withFieldSetbacks` bounds to `MAX_FIELD_SETBACK_M = 1_000` | source-verified |
| Setback tool | `set_field_setbacks` (order 105.2, `M/A/E`, `tools/registry/water.ts`) reads the parcel catalog features and writes those derived distances; caller-supplied distances are **echoed in `ignoredArgs`** and not applied; validates `waterClass` and `permanentVegetatedBufferFt` | source-verified |
| Opening field distances | `scenario.ts:693` only applies `setbackDistances` when `options.setbackDistances` is provided; the canonical opening `F-001` therefore starts with `distanceToWaterM/WellM/HouseM` **undefined** | source-verified |
| Community gate | `src/farmbench/engine/community.ts#waterSetbackGate` (used by `get_drift_risk`, `tools/registry/community.ts`) compares `distanceToWaterM` (or nearest water-body neighbour) against 30 m and returns `WATER_SETBACK_VIOLATION`; it is a readout, not a spray block | source-verified |
| Budget view | `#fieldWaterBudgetView` is a pure reader (`rightsMl`, `usedMl`, `remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, last irrigation, `windowAdvice`, `winterisation`, `waterPriorityAdvisory`); its only caller is `tools/registry/observability.ts` (`get_field_status` → `fieldWaterBudget`) — read-only, **no gating caller** (confirmed by grep) | source-verified |
| Priority advisory | `#waterPriorityAdvisory` (`seniority = age/10`, `curtailmentRisk = severity × (1 − seniority)`) is advisory and appears in the same reader and in `fieldDecisionProjection` as `curtailment.advisoryRisk` | source-verified |

## The material defect

`home_yard` features produce `distanceToWellM 45`, `distanceToHouseM 25`, `distanceToWaterM 60`. The breach bands are `<30 m`, `<15 m`, `<10 m`. **None of the three can ever fire for the canonical domestic-well parcel**, and the caller cannot set a closer distance because `set_field_setbacks` ignores caller numbers. With distances left unset (the default opening) the gate only emits `setback_unknown` and is also inert. Only a `flood_risk` parcel (water 8 m; that is the `river_bottom_80` surface parcel) can breach. The 0.7 efficacy factor, the `setback_breach:*` warnings and the community-complaint escalation are therefore unreachable for `domestic_well` on `home_yard`.

## Gate verdicts

- **Exposed** — pass. `set_field_setbacks` and `get_drift_risk` are registered once.
- **Reachable** — pass for the helper; **fail** for the domestic-well scenario in the sense that no reachable input produces a breach.
- **Executed** — pass. The check is called at both order time and settlement.
- **Effective** — **partial**: efficacy 0.7 is wired into settlement but cannot be triggered on `home_yard`.
- **Observable** — pass: warnings explain the missing distances.
- **Settled** — pass for the wiring; the effect is simply unreachable.

## Findings

- **DW-04 (Medium)** — `fieldSetbackDistancesFromFeatures` puts the `home_yard` domestic well at 45 m and house at 25 m, outside the `<30 m` / `<15 m` breach bands, while `set_field_setbacks` refuses caller distances. The settlement efficacy gate and complaint escalation are structurally unreachable for this entity.
- Note (not a finding): `fieldWaterBudgetView` is correctly a reader with a live `get_field_status` caller; nothing claims it blocks an action.
