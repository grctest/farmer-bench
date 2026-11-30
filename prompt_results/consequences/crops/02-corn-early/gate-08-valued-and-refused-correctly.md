# Gate 08 — Valued and refused correctly — corn_early

Gate statement: all hybrid outlets consume the same persisted grade, moisture, mycotoxin, and IP truth; no caller label upgrades a lot or erases the ceiling.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Spot/elevator/direct/contract/IP/donation/feed outlets |
| Registration/availability predicate | Channel `crop_ids` gating; IP programme terms `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Handler | `src/farmbench/tools/registry/logistics.ts` and `markets-specialty.ts` call sites into `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | None at sale; caller price/grade keys ignored; moisture profile inherited from `corn` via `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` |
| Scheduler/Night caller | Night downgrade only (`advanceWetHoldingClocks`) |
| Persisted state | Single grade via `src/farmbench/engine/drying.ts#effectiveGradeForLot`; identity gates `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` with 2% off-type tolerance |
| Observation/alert | Ticket previews quote graded value, never caller labels |
| Recovery action | Pre-sale drying changes persisted moisture first; labels cannot rescue grade |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`; contract fallback `#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Cash/receivable once per lot; IP premium only when `passedSpec` holds |

Verdict: Partial (off-type gate is live, but the approved-SKU alias means combined hybrid-IP behavior is not runtime-probed — see F-CE-01)
Evidence class: source-verified (combined behavior unverified).
