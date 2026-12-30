# Gate 01 — Triggerable and reachable

**Verdict: Partially functional.**

The whole-field cover-mix lifecycle is reachable through public tools, and the
interseed seam is reachable too, but the interseed seam does not enforce the
catalog window or soil-temperature gate, the zoned termination path bypasses the
service-credit writer, and there is no public residue-removal path for cover
biomass.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `plant_field` (`field_work`, order 11); `terminate_crop` (`field_work`, order 15.2); `plant_intercrop` (order 151, `M/A/E`); `graze_cover_crop` (order 152, `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`); `terminate_intercrop` (order 153); `get_intercrop_status` (order 154, read-only) — `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Registration / availability predicate | `TOOL_REGISTRY` includes all entries via `...intercroppingToolEntries` (`src/farmbench/tools/registry.ts`); `availableToolsForState` filters by phase, `tool.available`, and `prerequisite` (`livestock`); `providerVisibleTools` hides only `placeholder: true` entries. `graze_cover_crop` is hidden without livestock. |
| Handler | `plantIntercrop` / `grazeCoverCrop` / `terminateIntercrop` (`src/farmbench/engine/intercropping.ts`); `createPlantingWorkOrder` (`registry-work-order-planting.ts`); `createTerminateWorkOrder` (`registry-work-orders.ts`); `createZonedTerminateWorkOrder` for zoned fields |
| Engine mutation | `intercrop` seam and `forageKgHa`; `cropStand` on `plant_field`; `terminate_cover` work order on `terminate_crop`; `zone.cropStand` / `zone.standStatus` on zoned fields |
| Scheduler / Night caller | `scheduler/index.ts` advances work orders; completion calls `applyFieldOperationCompletion` (whole-field) or `applyZoneDECommit` (zoned D/E ops); Night `agronomy.ts` advances stands and sets `forageKgHa` |
| Persisted state | `field.intercrop`, `field.forageKgHa`, `field.cropStand`, `field.soil`, `field.residueKgHa`, `field.weedSeedbank`, `field.fieldHistory`, `field.serviceCreditPostedYearIndex`, `zone.cropStand`, `zone.priorCropHistory`, `workOrders`, `ledger` |
| Observation / alert | `get_field_status` (`coverMix` block) and `get_intercrop_status`; `intercropAlerts` via `observe-views.ts` alert fan-in; `field:${id}:cover_ready` alert (`observe-alerts.ts`, intercrop seam only) |
| Recovery action | `terminate_crop` (whole-field, machine+operator), `terminate_intercrop` (interseed seam), `graze_cover_crop` (livestock-gated) |
| Buyer / disposal gate | `harvestToInventory` throws `UNSELLABLE_CROP` for `handlingClass === 'cover_crop'` or null base price; `createHarvestWorkOrder` returns `UNPRICED_CROP` when `crop.base_price === null`; `harvestZone` throws `UNSELLABLE_CROP`; `settledLotPriceCents` refuses null base price |
| Ledger / NAV settlement | `applyCoverTermination` posts `cover_mix soil service credit: ${fieldId} year ${yearIndex}` (5,000¢/ac, `cash` debit / `other_income` credit) once per field-year; `soilServiceCreditCents` sums these by memo |
| Evidence class | `source-verified` (code + caller chain), `committed-artifact` (`cover_mix.json`) |

## Verdict rationale

- **Reachable**: `plant_field(cover_mix)` and `terminate_crop` are advertised in
  `M/A/E`; the whole-field completion chain (`terminate_cover` →
  `applyFieldOperationCompletion` → `applyCoverTermination`) is live.
- **Reachable**: `plant_intercrop` with `companionId: 'cover_mix'` is a
  registered public tool and sets the `intercrop` seam + `forageKgHa`.
- **Gap (F2)**: `plantIntercrop` does not consult `crop.planting.window`,
  `withinPlantingWindow`, or `soilTemperatureGate`; it starts at the full
  `INTERCROP_PROFILES.cover_mix.forageKgHa` (6,178 kg/ha).
- **Gap (F1)**: a zoned `terminate_crop` completes via `applyZoneDECommit`
  (`terminateZoneCover`) and never calls `applyCoverTermination`, so the
  service-credit / soil-N / seedbank writer is unreachable on zoned fields.
- **Gap (F6)**: no public tool threads a `ResidueFate` (`applyFieldOperationCompletion`
  accepts one, but no live caller supplies it).
