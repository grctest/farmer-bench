# 09 — Interaction with crops, livestock and storage

## Scope

Persisted dried moisture → grade → sale price; `advanceStoredCropQuality` and
`grainGradeAfterStorageDays`; the mycotoxin sample-grade gate at every outlet;
dry-matter conservation; heat damage persistence; one lot cannot be both fed
and sold.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Moisture persistence | `dry_batch` | `storageToolEntries` 25 | `dryBatch` | writes `moisturePct`, `grade` via `grainGradeAfterDrying`, resets storage age clock | lot record | batch + drying rows | none | `src/farmbench/tools/registry/storage.ts#dryBatch` | `source-verified` |
| Stored aging | Night `advanceStoredCropQuality` | `agronomy.ts` | — | `grainGradeAfterStorageDays` reads persisted `storageQuality` + moisture | lot `grade` | field/status | none | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | `source-verified` |
| Sale grade at all outlets | `sell_spot` / `settle_elevator` / `sell_direct` / Night fills | markets, logistics, channels | — | `effectiveGradeForLot` reads persisted moisture, wet hours, temp, DON, mates | lot | `spotQuoteForLot` | quote → cash | `src/farmbench/engine/drying.ts#effectiveGradeForLot` | `source-verified` |
| Mycotoxin ≥ 50 | same outlets | same | — | `mycotoxinRiskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` → `sample` | risk from `wetHoldingHours` | `grainStorageRiskReadout` | sample price | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | `source-verified` |
| Mycotoxin after drying | `dry_batch` | same | `dryBatch` | `clearWetClockIfDry` clears `wetHoldingHours` once dry, so the risk index drops to ~0 | `wetHoldingHours` removed | risk readout resets | — | `src/farmbench/engine/drying.ts#clearWetClockIfDry` | `source-verified` |
| Heat damage persistence | `dry_batch` | same | `dryGrainLot` | stores `heatDamageShare`/`heatDamageApplied`, grade `heat_damaged` (value 0.7) | lot | `heatDamageShare` | lower price | `src/farmbench/engine/drying.ts#dryGrainLot` | `source-verified` |
| One lot consumed once | sale / feed paths | — | — | `consumeInventoryQuantity` removes or reduces the lot; no shared reference | inventory | — | — | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | yes | all outlets call `effectiveGradeForLot` |
| Reachable | yes | — |
| Executed | yes | moisture/grade/storage-age writes |
| Effective | partial | mycotoxin risk is erased by drying (GD-07) |
| Observable | yes | storage risk readout + sampleGradeSuspected |
| Settled / durable | yes | persisted on the lot; `clearWetClockIfDry` is durable |
| Repeatable | yes | second dry pass sees the new moisture |

## Status

- Outcome: **Mostly functional**, with GD-07 (post-drying mycotoxin erasure).
