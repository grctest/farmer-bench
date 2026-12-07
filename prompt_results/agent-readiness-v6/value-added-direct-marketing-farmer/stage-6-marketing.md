# Stage 6 - Marketing

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `sell_direct`, `sell_product`, `sign_marketing_contract`, `place_limit_order`, `sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot`, `settle_specialty_contract` | source-verified |
| Reachable | Pass | standing/capacity/certification gates read state (`direct-channels.ts:115-126`) | source-verified |
| Executed | Pass | `markets.ts`, `market-channels.ts`, `markets-specialty.ts` handlers | source-verified |
| Effective | Pass | finished-good gate enforced at `markets.ts:203-214`, `market-channels.ts:810-826`, `markets-specialty.ts:967-983` | source-verified |
| Observable/recoverable | Pass | `EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `ELEVATOR_REJECTED` codes | source-verified |
| Settled/durable | Pass | one cash or receivable posting per settlement; `settleDueCollections` pays due collections (`marketing-contracts.ts:316`) | source-verified |
| Repeatable | Pass | second batch can be sold once capacity resets |

## Trace

- **Tool/schema:** `sell_direct`, `sell_product`, `sign_marketing_contract`, `place_limit_order`, `sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot`, `settle_specialty_contract`.
- **Registration/availability:** `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`.
- **Handler:** outlet handlers.
- **Engine mutation:** consume lot, post sale; specialty settlement uses `identityPreservedSettlementCents` (`specialty-contracts.ts:361`), `cleanoutComplete` (`285`), `refugeComplianceMet` (`416`).
- **Scheduler/Night:** `settleDueCollections` in the finance Night; `settle_elevator` posts settlement.
- **Persisted state/invariants:** contracts, direct-sale counters, receivables.
- **Observation/alert**: sale-block codes with enabling tools.
- **Ledger/NAV:** cash or receivables; caller price cannot override the engine register for `processed_*` lots (`finishedGoodPriceCentsPerKg`, `value-added-processing.ts:206`).
- **Source symbols:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#cleanoutComplete`, `#refugeComplianceMet`, `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `#signForwardContract`, `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`.
- **Evidence class:** source-verified.

Fully functional. `send_to_processing` (livestock-carcass receivable) was kept distinct from finished-good sales.
