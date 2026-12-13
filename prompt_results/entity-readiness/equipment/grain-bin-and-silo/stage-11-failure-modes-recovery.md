# Stage 11 - Failure modes and recovery

Verdict: **Partially functional** (source-verified). Finding GB-04.

## Claim under test

Overfill, an over-large mixing spread, unsafe entry, a failed bin/silo, a heating event, a storm/flood and a sale of an already-disposed structure each need a specific non-destructive code and a recovery path. Invariants must prevent a lot stored in a failed bin at healthy rates, double sale, and bushel non-conservation; a rejected operation leaves cash, condition and inventory unchanged.

## Matrix

| Failure | Rejection / consequence | Recovery | Evidence |
|---|---|---|---|
| Overfill | `UNSAFE_STORAGE` with shortfall and work-order block; state unchanged | free capacity, move, or sell | storage.ts 2560-2660; storage-logistics.ts 775 |
| Mixing spread | priced extra spoilage (no refusal); `+0.04` per point over 2, cap 0.25 | segregate or dry to one moisture | storage-logistics.ts 1239-1252 |
| Unsafe entry | specific reasons (O2, crust, harness, observer); no mutation | assign observer, harness, break crust, ventilate | drying.ts 1865-1884; bin-entry.ts |
| Failed bin/silo | `STRUCTURE_FAILED` on store; +0.25 Night multiplier | repair asset, then store | storage.ts 2425-2436; infrastructure-assets.ts 1205-1233 |
| Heating | `SILO_HEATING` notice + real bushel loss | aerate, move, dry | market-system.ts 680-710 |
| Storm/flood | storm notice + condition/write-down; flood mitigation tool | repair, protect | infrastructure-assets.ts; events.ts 1190-1204 |
| Sale of disposed structure | unknown structure id -> refusal | none needed | structures.ts 165-167, 184-190 |
| Double sale of grain | lot removed/quantity decremented on sale; haul receipt stamps | none | market-sale-paths |

## Invariants

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) plus storage-specific checks validate lot quantities, storage references and safe-integer money (1457-1465).
- The failed-bin rate refusal is enforced by `failedStorageSpoilageFactor` at Night, not by an invariant - and it is unreachable for the opening bin (GB-04).
- Overfill and entry refusals return the original `state`, so no partial mutation occurs.

## Notes

- The only advertised failure path that cannot be reached as documented is the failed-structure penalty on the opening hopper bin (GB-04); the silo's failure has no stored grain to affect because no silo storage exists (GB-05).
