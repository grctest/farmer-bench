# Findings and fixes — dry bean

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (Medium) — Buyer-gate breadth is not proven across all three outlets

- Where: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`); outlets `spot_elevator`, `coop_contract`, `food_hub` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `markets-specialty.ts#specialtyMarketToolEntries`).
- Consequence: one pricing authority exists, but this audit did not verify each outlet's wrapper calls it with the same persisted inputs (splits/foreign material/DON).
- Exact fix: add a parity test asserting each outlet prices the same lot identically (or is refused identically).
- Negative regression: wet/split/sample lot → lower or refused at all three outlets.
- Positive regression: sound lot → same price at all three (modulo documented basis).

## F2 (Low) — Dryer-temperature warning is not a lot-level alert

- Where: `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` / `maxDryingAirTempCForCrop` (`src/farmbench/engine/drying.ts:1157,1960`), `cropHeatDamageShare` (888,1167), `clampDryBeanHeatRecovery` (`src/farmbench/engine/storage-logistics.ts`).
- Consequence: a planned over-temperature batch is disclosed in plan output (`src/farmbench/tools/registry/storage.ts:1454`), but heat damage is only observable after the batch.
- Exact fix: refuse or warn before committing a batch above 35 °C with the exact damage forecast.
- Negative regression: plan 45 °C → warning/refusal and heat share if forced.
- Positive regression: plan 30 °C → no heat share.

## F3 (Low) — Sclerotinia pressure has season-level but not lot-level provenance

- Where: `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`), `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
- Status: pressure and grade exist; no defect found. No fix.
