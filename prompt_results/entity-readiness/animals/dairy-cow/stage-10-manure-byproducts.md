# Stage 10 - Byproducts and manure (including the calf)

**Status: Partially functional (source-verified).** Manure accrues at 25 kg/head/day, is charged a Night handling wage, and moves through the manure tools under mass-conservation invariants. The calf is head/value on the same herd with a colostrum mortality path, not a separate inventory animal until weaning.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| 25 kg/head/day accrues | tick | `livestock-tick.ts#advanceHerdForTick` `animal.daily_manure_kg_per_head/4`; `updateLivestock` adds head x rate | `herd.manureKg` | status | asset | source-verified |
| Night handling wage | Night | `MANURE_HANDLING_CENTS_PER_HEAD_DAY * headAfterFox` -> ledger | ledger | n/a | expense | source-verified |
| Land application with nutrients | `apply_manure` | `tools/registry/manure.ts` (pool/storage draw, acres, nutrient lines) | applications, storage | result | nutrient credit | source-verified |
| Setbacks/capacity | `apply_manure` | available-pool and storage capacity checks; `manure-invariants.ts#assertManureApplicationRecords`, `#assertManureStorageMassConservation` | records/levels | rejection | none | source-verified |
| Calf colostrum health path | `give_colostrum`, tick | `COLOSTRUM_WINDOW_DAYS=2`, `colostrumMortalityInputs` in `herdSufficiency` and the dam-disease leg | `herd.colostrum` | alert | newborn mortality | source-verified |
| Calf has a value | growth/wean | `weightAtAgeKg` on the herd, weaned premium (`weanedHeadPremiumCents`), `beef-calf` lot at processing | `avgWeightKg`, lots | status | sale value | source-verified |
| No double credit | invariants | application records reconcile applied = yearOne - volatilized; per-acre x acres = total | n/a | throws on corruption | n/a | source-verified |

## Trace

Manure accrues per tick into the herd pool and is charged a handling wage at Night. Applications draw only from the pool/storage and record nutrients that the invariant hub reconciles. A calf is added as head on the dairy herd, fed colostrum inside a 2-day window (unfed newborns raise mortality), and becomes a saleable `beef-calf` lot only through the wean/processing path.

## Findings

- **DC-15 (Low):** the calf is not a separate animal with its own head/value record at birth; it is indistinguishable from a milking cow inside the herd (see DC-06), which also means the calf's health and value cannot be tracked independently until weaned. Fix: materialise newborn individuals on the per-head table with `ageDays: 0` and `status: 'active'` so the calf is a real row. Positive: a calf appears in `get_herd_status` detail. Negative: aggregate head is unchanged.

(That raises the Low count to 6 - see the final tally in the README.)
