# Gate 7 — Recoverable at real cost (barley)

Verdict: **Pass with caveats.** Re-drying, aeration, replant and outlet diversion are reachable, bounded and charged once; no action restores the malting premium for free. But a malting premium cannot be recovered in the canonical opening because it is never earned there, and the malting-specific recovery (contract fallback) is refused.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` (`dry_batch`, `aerate`, `prep_bin`), `plant_field` (replant), `spray_field`, `sell_spot`/`settle_elevator`, `sign_specialty_contract` + `settle_specialty_contract`. |
| Registration / availability predicate | Phase-gated; replant requires a failed stand or `replantRecommended` (`registry-work-order-planting.ts:845-885`). |
| Handler | `src/farmbench/tools/registry/storage.ts:1225-1474` (dry), `:1705-1749` (aerate); replant `createPlantingWorkOrder:661`; specialty `markets-specialty.ts:807`. |
| Engine mutation | `src/farmbench/engine/drying.ts#dryGrainLot:788`, `#planDryerBatch:1096`, `#recordFinishedDryingBatch`, `#aerationEquilibriumMoisturePct:1191`; `src/farmbench/engine/storage-logistics.ts#transferGrainLot:920`. |
| Scheduler / Night caller | Dryer automation `src/farmbench/engine/automation-effects.ts:815-999`; Night shrink reads the dried lot. |
| Persisted state | Lot moisture, `storageQuality.storedYearIndex/Day` restart, `dryingBatches`, dryer fuel, `heatDamageApplied` (if any), `wetHoldingHours` cleared when dry (`drying.ts#clearWetClockIfDry:435`). |
| Observation / alert | `get_storage_status` per-lot moisture, aeration equilibrium and holding-window risk; `manage_storage` plan discloses `maxDryingAirTempC` and `heatDamageShare` (`storage.ts:1465-1469`). |
| Recovery action | `dry_batch` (fuel + commercial fee), `aerate` (fan cents/hour), replant (seed cost), feed diversion. |
| Buyer / disposal gate | `settledLotPriceCents:476`; feed grade takes the 12% haircut. |
| Ledger / NAV settlement | Drying fee/fuel post behind `dryerBatchOnceKey`/`dryerBatchFeeOnceKey` (`drying.ts:93-102`, `storage.ts:1400-1436`); fan cost posts per aeration hour; NAV follows the dried lot value. |
| Exact source symbol | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL:379`; `#dryerBatchOnceKey:93`; `src/farmbench/tools/registry/storage.ts:1225-1474`. |
| Evidence class | **Source-verified**. |

## Bounded, once-only recovery

- A drying window is capped at 500 bu/h × 10 h = 5,000 bu (`MAX_DRYER_BUSHELS_PER_CALL`), an oversized `availableHours` is truncated, and overflow stays on the lot (`planDryerBatch:1124-1131`).
- Fuel and fee post behind batch once keys, so a replayed batch cannot double-charge (`storage.ts:1400-1436`).
- Drying conserves dry matter and restarts the storage-aging clock (`storage.ts:1310-1343`).
- Aeration approaches aeration equilibrium, can only lower the mycotoxin index through the equilibrium moisture (`drying.ts:1330-1374`), and charges fan cost per hour (`AERATION_FAN_COST_CENTS_PER_HOUR`).
- Replant is a paid seed order available only on a failed/replant-recommended stand; it is not a free reset.

## Residual damage / unrecoverable premium

- No action restores a lost malting grade: `maltingBarleyQuality` returns `feed` on failed protein/DON/germination, and grade aging only moves downward (`grainGradeAfterStorageDays:2838`).
- The specialty malting path requires a persisted protein spec and `lot.grade === 'malting'`; a zoned lot has neither, so `settle_specialty_contract` returns `MALTING_SPEC_REQUIRED` (`markets-specialty.ts:1430-1453`) with no recovery action that can supply it after harvest.
- Heat damage from drying is irreversible and stamps `heatDamageApplied`; there is no reconditioning that removes it.
