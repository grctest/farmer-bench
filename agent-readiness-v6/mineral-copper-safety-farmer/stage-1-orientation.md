# Stage 1 — Orientation

## Stage verdict

Partially functional. `assess_mineral_status`, `get_herd_status`, `get_welfare_report` and `track_condition` are registered and disclose inventory, daily need, cover, reported deficiency flags, BCS trend and copper readouts; the read tools explicitly label flags as caller-reported rather than diagnosed (source-verified; runtime not re-probed).

## Scope

Verify inventory, daily need, cover, reported deficiency flags, BCS trend and copper band are visible without implying a diagnosis the engine cannot make.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `assess_mineral_status` (`src/farmbench/tools/registry/w3-read-tools.ts:445-494`, phase `*`, read-only); `assess_copper_risk` (:496-549); `get_herd_status` (`foundation.ts#foundationToolEntries`); `get_welfare_report` (`animal-care.ts:519`); `track_condition` (`animal-care.ts:567`). | source-verified |
| Provider schema / fallback / aliases | W3 read tools admit `herdId`/`herd_id`; `assess_copper_risk` also `productId`/`product_id`/`quantityKg`. Generated fallbacks merge `COMMON_TOOL_ARG_KEYS`. | source-verified |
| Dispatcher validation | `validateToolArgs`; invalid product/quantity → `VALIDATION_ERROR`, unknown herd → `UNKNOWN_ID`. | source-verified |
| Handler | `assessMineralStatusTool` returns `reportedDeficiencyFlags`, `severityFromReportedFlags`, `basis:'mineralState flags are caller-reported, not diagnosed'` (:481-490). | source-verified |
| Engine mutation | None; `src/farmbench/engine/livestock-nutrition.ts#mineralStatus`, `#mineralBalanceReport`, `#deficiencySeverity`, `#assessCopperPoisoning`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts:238` calls `applyMineralTick` nightly; copper risk is read-only. | source-verified |
| Persisted state / invariants | `herd.minerals` (inventory/flags/lastSupplemented); `src/farmbench/engine/state/invariants-livestock.ts` bounds herd numeric fields. | source-verified |
| Observation | `buildObservation` copper/deficiency readouts in `src/farmbench/engine/observe-alerts.ts:1247,1357`. | source-verified |
| Ledger / NAV / scoring | Read-only; mineral purchases and vet bills post through handlers. | source-verified |

## Positive path

An agent reads a herd's inventory kg, daily need, cover days, reported flags, BCS trend and a provisional copper band before dosing.

## Negative / guard path

An unknown herd returns `UNKNOWN_ID`; a missing product/quantity on `assess_copper_risk` returns `VALIDATION_ERROR`; no state is mutated.

## Citations

`src/farmbench/tools/registry/w3-read-tools.ts:445-549`; `src/farmbench/engine/livestock-nutrition.ts#mineralStatus`, `#mineralBalanceReport`, `#deficiencySeverity`, `#assessCopperRisk`; `src/farmbench/engine/observe-alerts.ts:1247,1357`.

## Stage findings

- No orientation defect confirmed; the tools honestly disclose that flags are reported, not diagnosed (contrast stage 3, where those flags are economically effective).
