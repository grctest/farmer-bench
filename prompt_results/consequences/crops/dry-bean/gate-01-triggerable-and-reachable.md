# Gate 1 — Triggerable and reachable (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- Plant outside window: `plant_field` is public (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking.
- Skipped harvest: harvest is agent-initiated (`createHarvestWorkOrder`); `DRY_BEAN_SHATTER_DEADLINE_DAY = 234` (`src/farmbench/engine/crop-quality.ts:2137`) is consumed by `dryBeanPodShatterLb` (2148) at harvest completion (`src/farmbench/engine/crop-completion-harvest.ts:1260`) and in alerts (`src/farmbench/engine/observe-alerts.ts:1487`).
- Wet harvest/hot bin: `store_grain`/`manage_storage`, `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`), severe moisture gate in `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`).
- Overheated dryer: `dry_batch`/dryer controller → `maxDryingAirTempCForCrop` (`src/farmbench/engine/drying.ts:1157,1960`), `cropHeatDamageShare` (888,1167), `clampDryBeanHeatRecovery` (897).
- Sclerotinia: `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`) and `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
- Mycotoxin/buyer: `donAdjustedMycotoxinRisk`, `cropQualityRefusal`/`saleRefusalFor`.

Persisted state: stand, pathogen pressure, lot moisture/grade, bin state. Observation: field/dryer/bin alerts. Recovery: re-dry, aerate, recondition, regrade, divert, replant. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
