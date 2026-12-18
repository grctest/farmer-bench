# Stage 11 — Zonal settlement and NAV

**Verdict: Partially functional** [source-verified].

`scoring.ts#cropAssetValues:1462-1494` calls `realism/zone-nav.ts#zoneCropValues` first and only falls back to `field.cropStand` when the zone path returns null, so live zone stands are the finer truth with no double count. `zoneCropValues` values each non-failed zone stand with `growingCropValueCents`/`perennialStandValueCents` × zone acres × grid quality factor; zone `yieldPotentialPct` is embedded once at `plantZone` (`crop-zones.ts:507-571`), so `fieldZonesYieldFactor` is deliberately **not** reapplied here (`:66-68` comment). `harvestZone` mints one lot per zone at a state-derived reference price (`crop-zones.ts:1384-1394`). `computeDetailedNav` (`scoring.ts:1922`) delegates to `computeNav` and reconciles to it (`:1918-1920`). Under `standard` absent zone keys, `zoneCropValues` returns null and `computeNav` is unchanged.

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Zone value first, no double count | `scoring.ts#cropAssetValues:1469-1474`, `zone-nav.ts#zoneCropValues:17-69` | `computeNav` via `collectRawSums` (`scoring.ts:809,1032`) | source-verified |
| Per-zone yield/quality → lot | `crop-zones.ts#plantZone:507-571`, `#harvestZone:1310-1431`, `harvestToInventory` | `crop-zone-commit.ts:1062-1124` settles lot + zone history | source-verified |
| Rolled-up scalars reach readers | `field-zones.ts#rollupZoneScalars:254`, `#fieldZonesYieldFactor:175` | only `describeFieldZones:554-555` (reader), not the lot/sale path | source-verified |
| Detailed NAV reconciles | `scoring.ts#computeDetailedNav:1922`, `#assertNavBreakdownReconciles:1450` | `state/nav.ts#detailedNavSync` (state-model map) | source-verified |
| Soil-quality NAV adjustment | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE:406`, `environmentalQualityBreakdown:579-626` | `collectRawSums:823`, `computeNav:1032`; uses `field.soil` only | source-verified |
| Standard bit-identical | `zone-nav.ts:23-33` null; `scoring.ts:1475-1494` field fallback | absent `zones` → field stand path unchanged | source-verified |

## Complete trace

- **Public tool + schema.** `get_field_status`, `get_management_zones`, `get_observation` (NAV basis), `sell_product`/contract tools for the resulting lots; sale outlets apply grading/quality gates uniformly (`crops.md#Valuation and moisture`, `marketing-channels.md` map).
- **Registration + availability.** Reads in `TOOL_REGISTRY`; sale tools gated by domain/inventory as in `registry.ts:1058-1078`; zone stands do not create a separate sale channel — one `CommodityLot` per zone settles through the same outlets.
- **Handler.** `crop-zone-commit.ts#settleZonedHarvest:307` derives moisture/grade/combine/contract/nutrient/straw terms from this zone's stand and acres (`:1057-1111`), then `harvestZone` mints the lot and appends zone history.
- **Engine mutation.** Lot is added to `state.inventory` with `fieldId`/`zoneId`; zone stand returns to fallow (or continues for flower cuts); `zoneSoils` nutrients exported; ledger posts once via the work-order completion path.
- **Scheduler/Night caller.** D/E work-order completion (`crop-zone-commit.ts#applyZoneDECommit`); Night grid close publishes `qDayByZone` consumed by `zoneCropValues` (`zone-nav.ts:34,50`).
- **Persisted state + invariants.** `InventoryLotState`, `field.zones[].cropStand`, `gridQuality.fields[field.id].qDayByZone`, `field.zoneHistories`; `assertStateInvariants` and `assertLedgerBalanced`; graded-lot stamps checked in `invariants-extra.ts#assertHistoryAndGradedLots:2377+`.
- **Observation/alert.** `computeDetailedNav` emits per-zone/lot/head lines that reconcile to `computeNav`; `describeFieldZones` publishes `yieldFactor`/`scalars`.
- **Ledger/NAV.** Growing/perennial crop buckets take zone values; soil-quality bucket uses field mean (ZONE-F); no double count because the fallback is exclusive.
- **Exact source symbol set.** `scoring.ts:406,569-626,809,823,1032,1450,1462-1494,1922`; `zone-nav.ts:1-69`; `crop-zones.ts:485-571,1229-1431`; `crop-zone-commit.ts:307,1055-1139`; `field-zones.ts:175-190,254-296,528-566`; `state/nav.ts#detailedNavSync`.

**Findings:** ZONE-E (Low) — the prompt's claim that `rollupZoneScalars`/`fieldZonesYieldFactor` roll per-zone yield into the lot/sale is not literally true; they are reader-side only. ZONE-F (Medium) — the 8,000¢/acre soil-quality bucket ignores `zoneSoils`. See `findings-and-fixes.md`.
