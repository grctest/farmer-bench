# Gate 09 — Settled and durable

Spoilage, fees, fuel, repair, sales, receivables, liabilities, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Haul, store, dry, repair, and sale tools post through one ledger path | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Deterministic lot ids make haul/repair/dry completion idempotent | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Handler | Heat-damage stamp stops repeated re-dry haircuts | `src/farmbench/engine/drying.ts#dryingHeatDamageApplies` |
| Engine mutation | Dry-matter conservation plus integer rounding on every quantity move | `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Scheduler/Night caller | Dual field-operation/work-order hooks share one idempotency key | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Persisted state | Fee stamps, clocks, grades, and failure flags persist across ticks/years | `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear` |
| Observation/alert | NAV breakdown and trial-balance views read posted truth | `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport` |
| Recovery action | Repair and commercial-dry charges post once with markers | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | Settlement grade after storage is deterministic on replay | `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage` |
| Ledger/NAV settlement | Ledger, NAV, forced-liquidation NAV, scoring, and invariants hold | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
