# Stage 10 - Byproducts and manure

**Status: Fully functional at source level (source-verified).** The dog's 0.5 kg/head/day manure is a persisted herd stock carrying the same application/storage/invariant rules as other livestock, and the feed-in/manure-out mass balance is consistent (0.5 kg feed -> 0.5 kg manure per catalog values).

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| 0.5 kg/head/day accrues | tick | `livestock-tick.ts#advanceHerdForTick` `daily_manure_kg_per_head/4`; `updateLivestock` | `herd.manureKg` | status | asset | source-verified |
| Night handling wage | Night | `MANURE_HANDLING_CENTS_PER_HEAD_DAY * headAfterFox` -> ledger | ledger | n/a | expense | source-verified |
| Re-enters nutrient cycle | `apply_manure` | `tools/registry/manure.ts` (pool/storage draw, acres, nutrient lines) | applications | result | nutrient credit | source-verified |
| Setback/capacity/once-only | `apply_manure` | available-pool and storage-capacity checks; `manure-invariants.ts#assertManureApplicationRecords`, `#assertManureStorageMassConservation` | records/levels | rejection | none | source-verified |
| No negative/duplicate stock survives | `end_phase` | `invariants-livestock.ts#assertLivestock` (non-negative reserves incl. `manureKg`), manure invariants at Night close | validates | throws | n/a | source-verified |

## Trace

Manure accrues on the herd each tick, the handling wage posts at Night, and the manure tools are the only writers that draw it into storage or onto fields with nutrient accounting. The invariant hub rejects negative or inconsistent stock at Night close. A dog produces no other byproduct.

## Findings

None. The species has no product, but its manure is a consistent, persisted and priced byproduct.
