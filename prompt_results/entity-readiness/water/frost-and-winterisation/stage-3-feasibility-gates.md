# Stage 3 — Feasibility gates

Verdict: **Fully functional** [source-verified]. All seven named rejection codes exist as specific, non-destructive paths with actionable next tools; both `irrigate_field` and the sensor/schedule paths share the same order-time gate.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `irrigate_field` (`tools/registry/field-work.ts:470`), `schedule_irrigation` (`:294`), `schedule_fertigation` (`:349`), all routed through `assertIrrigationOrderGates`. |
| Reachable | Pass | `parcelSupportsIrrigation` needs `irrigation_pivot` or `home_yard` (`water-rights.ts:185-193`); a held right or tracked pivot makes the field irrigable. |
| Executed | Pass | `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:26`) calls `checkIrrigationFeasibility` and `fieldWaterSetbackCheck` before work-order commit. |
| Effective | Pass | Rejections leave `state` unchanged (each branch returns the original `state`); success persists `feasibility.water`; settlement re-checks the same gates. |
| Observable/recoverable | Pass | Codes carry `reason`, `suggestedMm`, `remedies`, `enablingTool`; burst gate names `repair_burst_pipe`, capacity names `irrigate_field`. |
| Settled/durable | Pass | `applyIrrigateCompletion` (`:1726`) re-runs the burst/right/well checks at completion, so a queued order cannot bypass them. |
| Repeatable/economical | Pass (static) | Guard paths fail safely; no cash posts on denial. |

## Rejection-code map (all source-verified)

| Code | Source | Next enabling tool / remedy |
|---|---|---|
| `NO_WATER_RIGHT` | `water-rights.ts:757-762` (no held right / parcel not irrigable); expiry variant `WATER_RIGHT_EXPIRED` (`:1775`, `:1534`) | `buy_water_right` |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | `:797-808` | reduce acres to `permittedAcres` |
| `WATER_RIGHT_EXCEEDED` | `:812-823` | reduce mm to `remainingMm` |
| `WELL_CAPACITY_EXCEEDED` | `:833-849` | `reduce_mm`, `split_across_days`, `end_drought`; `enablingTool: irrigate_field`, `suggestedMm` |
| `PIPE_BURST_ACTIVE` | `:733-748` via `applyBurstFromField` | `repair_burst_pipe`, `burstUntilDay` |
| `SOIL_SATURATED` | `:768-779` | wait for ET/drainage |
| `BELOW_WILTING_POINT` | `:780-796` | bare field; no standing crop to reward water |
| `IRRIGATION_ASSET_FAILED` | `field-work-irrigation-gates.ts:40-60` | `repair_infrastructure_asset`, failed asset ids |

## Complete trace

- **Public tools/actions & schema**: `irrigate_field` requires `[fieldId|field_id]` + `[mm|depthMm|depth_mm]` (`registry.ts:520-523`); its fallback keys include `winterised`, `growthStage`, `uniformityPct` (all caller assertions echoed, not honoured).
- **Registration/availability**: `field-work.ts:467-489`; shared gate exported at `:114`.
- **Handler**: `createIrrigateWorkOrder` + `assertIrrigationOrderGates` (`field-work.ts:482-487`); sensor path `crop-animal-expansion.ts:312-332`; fertigation `:358-365`.
- **Engine mutation**: `checkIrrigationFeasibility` (`water-rights.ts:718-859`) — burst gate first, then `ensureFieldWater`, soil gates, right acreage/limit, well capacity (with `pumpedTodayLitres` and transient drought cut). `wellCapacityMm` (`:366-384`) = `capacityLpm × 1440 × condition/100 × availability / (acres × 4,046.8564224)`.
- **Scheduler/Night caller**: completion re-check in `applyIrrigateCompletion` (`:1745-1817`); Night burst stamping in `agronomy-field-weather.ts`.
- **Persisted state/invariants**: `state.water` rights/wells; `state.fields[].soil.waterMm`, `cropStand`, `distanceTo*M`; invalid states rejected by `state/invariants-sensing-marketing-water.ts`.
- **Observation/alert**: `get_water_status` publishes `wellCapacityMmAtAcres`, `pumpedTodayMm`, `windowAdvice`, `burst`; `nextRejectionCode` is derived from a 1 mm feasibility probe in `observe-alerts.ts#fieldDecisionProjection`.
- **Ledger/NAV settlement**: denied calls post no ledger entry; a completed pass posts one energy debit (stage 11).
- **Exact symbols**: `water-rights.ts#checkIrrigationFeasibility`, `#ensureFieldWater`, `#parcelSupportsIrrigation`, `#wellCapacityMm`, `# IrrigationFeasibility`, `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
- **Evidence class**: source-verified.

## Notes

- `resolveWaterCallerInput` / `resolveIrrigationCallerInputs` (`water-rights.ts:1542-1671`) is the override-resistance proof: moisture is advisory, uniformity/stage caller values only fill absent persisted values and are echoed in `ignoredArgs`, asserted grade/price/permit are refused.
- The burst detection inside `checkIrrigationFeasibility` builds a clock with `ticks: 0`/`phase: 'afternoon'`; `burstActive` only reads `yearIndex`/`day`, so this is sound.
