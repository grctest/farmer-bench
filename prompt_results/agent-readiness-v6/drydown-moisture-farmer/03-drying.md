# Stage 3 - Drying

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_storage` (`estimate`/`dry`/`dry_batch`), `store_grain` registered |
| Reachable | Pass - dryer structure/fuel, wet lot |
| Executed | Pass (source) - batch planner caps at 500 bu/h x 10 h |
| Effective | Pass (source) - moisture removed, dry matter conserved, heat damage priced |
| Observable/recoverable | **Partial** - a partial batch commits state but returns `CAPACITY_EXCEEDED` (`F31-02`) |
| Settled/durable | Pass (source) - once keys stop double fuel charge |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Batch planner caps capacity and discloses overflow | `src/farmbench/engine/drying.ts#planDryerBatch`, `#MAX_DRYER_BUSHELS_PER_CALL` | SV |
| Fuel scales with moisture removed | `#dryerBatchFuelGallons` | SV |
| Dry matter conserved | `#dryGrainLot` (`output = qty*(100-m)/(100-target)`) | SV |
| Drying air temperature ceiling is crop-specific (60 C grain, 35 C dry bean) | `#MAX_DRYING_AIR_TEMP_C`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop` | SV |
| Dryer batches are recorded and validated | `#recordFinishedDryingBatch`, `#assertDryingBatchState` | SV |
| Fuel/fee post once per batch | `#dryerBatchOnceKey` | SV |
| Partial pass commits merged lot, dryer, batch and ledger while returning `CAPACITY_EXCEEDED` | `src/farmbench/tools/registry/storage.ts:1590-1662` | SV |

## Trace

- Tool: `manage_storage action=dry_batch` (M/A/E).
- Availability: dryer, fuel, wet lot, bin entry safety.
- Handler mutation: lot quantity/moisture/value/grade; dryer state; ledger.
- Night: Night dryer controller can record batches.
- Persisted state: `dryingBatches` bounded queue; storageQuality moisture copy.
- Observation: drying status; risk readout.
- Ledger/NAV: fuel + commercial fee once.
- Rejection/recovery: partial overflow is retryable, but the code says failure.

## Notes

`F31-02`: because the state is committed under a rejection code, an agent that treats `CAPACITY_EXCEEDED` as "nothing happened" retries with stale expectations, while an agent that treats committed state as successful gets no positive code.
