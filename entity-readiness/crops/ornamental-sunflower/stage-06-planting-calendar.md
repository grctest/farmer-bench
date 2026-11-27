# Stage 6 — Planting calendar: right, too early, too late

**Gate result:** Exposed ✓ (generic calendar) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-01, SF-05, SF-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Planting timing and weather losses`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Planting slopes and soil-temp gates are live; oilseed `sunflower` has a row | `timing-curves.ts#PLANTING_SLOPES:34` (`sunflower` at :69-74), `#plantingDateYieldFactor:147`, `#soilTemperatureGate:188`, `#calibratedPlantingYieldFactor:386`, `#calibratedPlantingSoilTempGate:406` | source-verified | Exposed ✓ (oilseed) |
| Final planting deadline/coverage/void factor are live generically | `timing-curves.ts#FINAL_PLANTING_DAYS:908-917`, `#finalPlantingCoverage:946-956`, `#FINAL_PLANTING_VOID_FACTOR:959` | source-verified | Effective (generic) |
| Crusting/replant curves are live | `timing-curves.ts#crustingEmergenceLossFraction:434`, `#replantTriggered:550` | source-verified | Effective (generic) |
| No ornamental row in any timing table; oilseed row must not be aliased | `timing-curves.ts:34,908` | source-verified | **Reachable ✗** (SF-09) |
| No ornamental seed lot can enable a plant order | `input-market.ts#requireSeedInventoryForPlantOrder:1297`, `#seedProductIdForCrop:1255-1257` | source-verified | Reachable ✗ (SF-05) |
| `get_crop_guide` has no ornamental window | `observability.ts#getCropGuide:1450-1457` | source-verified | Observable ✗ |
| A bloom cut needs less season than oilseed maturity, so the oilseed 1200-GDD target would be wrong | `catalog/data/crops/sunflower.json:gdd`; `phenology.ts:293-345` | source-verified (source-derived arithmetic) | Effective ✗ |

## Full trace

- **Public tool / action + schema.** `plant_field`, `record_crop_plan`, `get_field_budget`, `get_crop_guide`, `order_input`; generated schemas at `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `registry.ts:578,714`; planting requires a catalog-valid id and a real seed lot (`input-market.ts:1297`) — both fail for the ornamental id.
- **Handler.** `crop-completion.ts:2394` applies `plant` with `timing-curves` factors and `crop-zone-commit.ts:211` GDD target; only oilseed values resolve.
- **Engine mutation.** One `gddTarget`, one `predictedFloweringDay` (`phenology.ts:293-321`); no bloom-cut calendar for stems.
- **Scheduler / Night caller.** `scheduler/index.ts:234`; `agronomy.ts:775`; `insurance-engine.ts#settleDuePreventedPlanting` uses the shared calendar for known crops.
- **Persisted state and invariants.** `state/invariants.ts:830` validates `gddTarget`; no ornamental stand.
- **Observation / alert.** No ornamental window, deadline or replant decision.
- **Ledger / NAV settlement.** Seed expense posts via `registry-work-order-planting.ts#postPlantingSeedExpense:381` for known crops only.
- **Exact symbols.** `timing-curves.ts:34,69,147,188,386,406,434,550,908,946`; `input-market.ts:1255,1297`; `crop-completion.ts:992`; `observability.ts:1438`.

## Defects

SF-09 (High): oilseed slope/target must not be aliased onto the ornamental crop. SF-05 (High): no distinct seed SKU gates planting.
