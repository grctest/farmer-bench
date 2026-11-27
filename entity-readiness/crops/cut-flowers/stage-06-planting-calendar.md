# Stage 6 — Planting calendar: right, too early, too late

**Gate result:** Exposed ✓ (generic calendar) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-01, CF-07, CF-08).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Planting timing and weather losses`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Planting slopes, soil-temp gates and calibrated variants are live per crop | `timing-curves.ts#PLANTING_SLOPES:34`, `#plantingDateYieldFactor:147`, `#soilTemperatureGate:188`, `#calibratedPlantingYieldFactor:386`, `#calibratedPlantingSoilTempGate:406` | source-verified | Exposed ✓ (generic) |
| Final-planting deadline, coverage and void factor are live | `timing-curves.ts#FINAL_PLANTING_DAYS:908-917`, `#finalPlantingCoverage:946-956`, `#FINAL_PLANTING_VOID_FACTOR:959` | source-verified | Effective (generic) |
| Crusting/replant curves are live for known crops | `timing-curves.ts#crustingEmergenceLossFraction:434`, `#replantTriggered:550` | source-verified | Effective (generic) |
| No `cut_flowers` row exists in any timing table | `timing-curves.ts:34,908`; `crop-zones.ts#ZONE_GDD_TARGETS` | source-verified | **Reachable ✗** (CF-07) |
| `get_crop_guide` has no flower window to publish | `observability.ts#getCropGuide:1450-1457` | source-verified | Observable ✗ (CF-07) |
| No flower seed lot can enable a plant order | `input-market.ts#requireSeedInventoryForPlantOrder:1297`, `#seedProductIdForCrop:1255-1257` | source-verified | Reachable ✗ (CF-08) |
| Four-cut season budget (four GDD cycles before frost/day 365) is unrepresentable | `phenology.ts#createCropStand:293-345` (single `gddTarget`) | source-verified (source-derived arithmetic) | Repeatable ✗ (CF-04) |
| Prevented-planting insurance uses the same calendar for known crops | `engine/insurance-engine.ts#settleDuePreventedPlanting`; `lat.md/enterprise-economics.md:23` | source-verified (CA for doc) | Effective (no flower row) |

## Full trace

- **Public tool / action + schema.** `plant_field`, `record_crop_plan`, `get_field_budget`, `get_crop_guide`, `order_input`; schemas from `tools/input-schema-fallbacks.ts:881`, validation at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `tools/registry.ts:578,714`; planting work orders require a catalog-valid crop id and a real seed lot (`input-market.ts:1297`) — both fail for flower ids.
- **Handler.** `crop-completion.ts#applyCropWorkOrderCompletion:2394` applies `plant`, using `timing-curves` factors and `phenology.ts#createCropStand:293`; `crop-zone-commit.ts:211` commits a GDD target from the catalog row. No flower row means no target.
- **Engine mutation.** Stand creation seeds `gddTarget = crop.gdd.to_maturity_c_days` (`crop-completion.ts:992-995`), one `predictedFloweringDay` and a single season — not four cycles.
- **Scheduler / Night caller.** `scheduler/index.ts:234` binds operators; `agronomy.ts` advances GDD per tick; `insurance-engine.ts` settles prevented planting on the shared calendar for known crops only.
- **Persisted state and invariants.** Stand and field history persist; `state/invariants.ts:830` validates `gddTarget > 0`. No flower stand to validate.
- **Observation / alert.** No flower window, deadline or replant decision is published (`observability.ts:1438`, `observe-alerts.ts:2309`).
- **Ledger / NAV settlement.** Seed expense posts at planting (`registry-work-order-planting.ts#postPlantingSeedExpense:381`) only for catalog crops; a flower order cannot reach it.
- **Exact symbols.** `timing-curves.ts:34,147,188,386,406,434,550,908,946,959`; `crop-completion.ts:992`; `phenology.ts:293`; `input-market.ts:1255,1297`; `observability.ts:1438`.

## Defects

CF-07 (High): no planting row or published window; a too-late flower seeding cannot be priced against a deadline. CF-08 (High): no seed SKU gates the plant order. CF-04 (Critical): a single season target leaves no room to budget four cuts.
