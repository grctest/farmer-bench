# Stage 5: Herd accounts — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

Grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N, then through `allocateSequentialShares`, `reserveCoverageDays` and `advanceHerdForTick`; `manureHandlingEconomics` must have a live caller before being treated as settlement.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `graze_cover_crop` (`M/A/E`), `get_herd_status` (`*`); herd Night pass is internal | source-verified |
| Provider schema / fallback / aliases | Herd id aliases `herdId`/`herd_id` exposed | source-verified |
| Dispatcher validation | Domain prerequisite `livestock`, herd existence and species checks | source-verified |
| Handler | `grazeCoverCrop` credits `feedReserveKg`, `feedReserveValueCents`, `manureKg` and field N | source-verified |
| Engine mutation | `advanceHerdForTick` depletes reserves, updates condition/mortality using persisted quantities; `allocateSequentialShares`/`reserveCoverageDays` are live helpers within `livestock-reserves` | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` is called by `livestock.ts` each Night tick | source-verified |
| Persisted state / invariants | Herd reserves and manure kg persist; `assertStateInvariants`/livestock invariants hold | source-verified |
| Observation / alert | `get_herd_status` and reserve alerts expose coverage days and hunger tiers | source-verified |
| Ledger / NAV / scoring | Feed value uses the nominal per-kg constant; herd assets enter NAV through livestock buckets; `manureHandlingEconomics` has no live caller (L-60-3) | source-verified |

## Positive path

Grazed feed raises herd reserves and is consumed by the Night herd pass with condition/mortality effects; manure N enters the field pool.

## Negative / guard path

No caller invokes `manureHandlingEconomics`, so hauling/spreading labour and equipment costs are not settled for companion manure; reserve shortfalls surface through alerts rather than a forced mutation.

## Exact source citations

- src/farmbench/engine/intercropping.ts#grazeCoverCrop
- src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares#reserveCoverageDays#publishedReserveStatus#NOMINAL_FEED_VALUE_CENTS_PER_KG
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick
- src/farmbench/engine/livestock.ts
- src/farmbench/engine/grazing.ts#manureHandlingEconomics

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-60-3 (Low)** — `manureHandlingEconomics` has no live caller.
