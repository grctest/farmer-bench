# Gate 6 — Observable and actionable (oats)

**Gate requirement:** frost, drought, wet-harvest and mould alerts disclose
cause, severity, ids, deadline and enabling tool before loss.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_storage_status`, `get_replant_advice`, `manage_work_windows` |
| Registration and availability predicate | Observe domain, phase `*` `[source-verified: src/farmbench/tools/registry/observability.ts:235-241, :496-502, :2732-2738]` |
| Handler | Observation builders and alert collectors `[source-verified: src/farmbench/engine/observe.ts#buildObservation;
  src/farmbench/engine/observe-alerts.ts]` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Night notices appended by the market/agronomy systems `[source-verified: src/farmbench/engine/market-system.ts:532-547, :688-700]` |
| Persisted state | Alerts and notices are projections; the underlying stand/lot state is persisted `[source-verified]` |
| Observation/alert | See table below |
| Recovery action | Named per row |
| Buyer/disposal gate | Not applicable |
| Ledger/NAV settlement | None |
| Evidence class | source-verified |

## Earliest actionable disclosures

| Omission | Earliest disclosure | Cause / severity / ids / deadline | `enablingTool` resolves? |
|---|---|---|---|
| Frozen or cold seedbed | `plant_field` result warnings `cold_seedbed:<C>` and frost gate; catalog window and 4 °C gate published by `plantingWindowsForCrop` | Cause: soil temp below the 4 °C oats gate; severity: reduced `predictedSeedQuality`; ids: field id in result; deadline: final planting day 120 (Apr 30) | The warning is text on the planting result; the action is the tool itself. No phantom tool. `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:1442-1465;
  src/farmbench/tools/work-order-planning.ts:183-256]` |
| Frost at boot | `get_field_status` frost-escape projection (`predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`); after injury the `crop:frost:<field>` alert at ≥20% damage | Cause: forecast below hardiness; severity: graded frost factor; ids: field; deadline: projected frost day | `get_field_microclimate` for the alert; `manage_water_ops action=frost` is the paid guard (18,000 ¢/night) `[source-verified: src/farmbench/engine/phenology.ts:127-162;
  src/farmbench/tools/registry/observability.ts:892;
  src/farmbench/tools/registry/water-operations.ts:85-159;
  src/farmbench/engine/observe-alerts.ts:1337-1345]` |
| Drought at boot | Stand telemetry `waterStressKyStage` / `etDeficitFactor`; field-status water rows; drought event notices | Cause: ET deficit; severity: Ky-weighted factor; ids: field; deadline: stage window | `get_field_status`, `irrigate_field` when a water system exists `[source-verified: src/farmbench/engine/agronomy.ts:1946-1995;
  src/farmbench/engine/observe-alerts.ts:1346-1379]` |
| Wet harvest forecast | `get_field_status` 7-day predicted harvest moisture (`predictedHarvestMoistureFor`, basis-labelled); standing-shatter alert at ≥5%; harvest-window warning | Cause: moisture/delay; severity: loss %; ids: field/lot; deadline: harvest window Jul 5–25 | `harvest_field`; `get_replant_advice` for stand decisions `[source-verified: src/farmbench/tools/registry/w3-read-tools.ts:135;
  src/farmbench/tools/registry/observability.ts:1096, :1190;
  src/farmbench/engine/observe-alerts.ts:1380-1397]` |
| Mouldy / damp bin | `WET_HOLDING_LIMIT` notice at the 120–168 h profile limit; `SILO_HEATING` notice only above 20% moisture / 20 °C / 24 h; `get_storage_status` wet-holding and mycotoxin readout | Cause: wet holding; severity: hours and realized loss cents; ids: lot; deadline: wet limit | `manage_storage` (dry/aerate/isolate) `[source-verified: src/farmbench/engine/market-system.ts:532-547, :688-700;
  src/farmbench/tools/registry/storage.ts:2706-2783;
  src/farmbench/engine/observe-alerts.ts:4443;
  src/farmbench/engine/observe-views.ts:1297-1343]` |
| Disease / skipped scout | **None for oats.** No oats pest profile exists, so no disease alert, pressure or spray window can fire | n/a | F1 `[source-verified: src/farmbench/engine/pests.ts:339-507]` |

Every published notice hint is normalized through `noticeEnablingTool` and
checked against the installed registry names
`[source-verified: lat.md/tools.md:49-51;
src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference]`.

## Verdict

**Partial.** Frost, drought, wet-harvest and wet-bin information is available
with real ids and resolving enabling tools, but: the frost alert is
after-the-fact (the projection is on-demand only); the mould alert fires at the
wet-holding limit rather than at the sample-grade risk threshold; and the
disease signal is entirely absent for oats (F1).
