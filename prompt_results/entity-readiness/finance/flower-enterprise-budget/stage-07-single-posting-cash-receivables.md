# Stage 7 — Single posting of cash and receivables — flower budget

Verdict: **Functional**. Florist sales settle graded lots once through the shared ledger and lien guard; no double-post path found. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `postLedgerEntry` single posting | source-verified | `engine/ledger.ts#postLedgerEntry` | present |
| Settlement ticket reconciles receivables | source-verified | `elevator.ts#buildSettlementTicket` | present |
| Lien guard at outlets | source-verified | `lienSaleGuard` in market registries | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sell_direct`, `sell_spot`, contract sale |
| Exact schema | no caller price |
| Registration / availability | markets channels |
| Handler | validates lot, grade, lien, then posts |
| Engine mutation | removes lot, credits cash/receivables once |
| Scheduler/Night caller | synchronous sale |
| Persisted state / invariants | ledger postings, lot removal |
| Observation / alert | settlement ticket |
| Ledger / NAV settlement | one balanced posting |
| Exact source symbols | `postLedgerEntry`, `buildSettlementTicket`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
None.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Post-remediation context: FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
