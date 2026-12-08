# Gate 8 — Valued and refused correctly

**Verdict: Fully functional (source-verified).**

Every outlet consumes one sale gate and one food-safety hold; no premium relabel or weaker outlet.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, processor delivery, honey sale, donation/feed |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | none (read-only gates) |
| Scheduler / Night caller | n/a |
| Persisted state | herd disease/treatment, lot grade/hold/residue, apiary withdrawal |
| Observation / alert | `herdDecisionProjection` |
| Recovery action | treat / re-test |
| Buyer / disposal gate | `livestockSaleGate`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `apiarySaleBlocked` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Evidence class | source-verified |

## Notes
`apiarySaleBlocked` holds honey on a live withdrawal clock or an unresolved residue violation and is
re-checked at sale, so bottling early cannot escape a later hold (`food-safety.ts:940-969`). The sale
gate publishes one code set (`STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`,
`WITHDRAWAL_BLOCKED`, `TRACEABILITY_INCOMPLETE`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`).
Honey is gated only for `productId === 'honey_extracted'`, which is the only hive product id in the catalog (F3 was invalidated in the enhancement pass).
