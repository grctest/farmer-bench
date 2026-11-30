# Gate 7 — Recoverable at real cost (barley)

Re-drying, aeration, reconditioning, regrading and diversion are reachable, bounded and charged once without free premium restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Re-dry path | Drying estimate live | src/farmbench/engine/drying.ts#estimateDrying (source-verified) |
| Re-grade to feed | Stored-grade recompute after conditioning | src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays (source-verified) |
| Replant path | Trigger + economics bounded | src/farmbench/engine/timing-curves.ts#replantTriggered (source-verified) |
| Diversion path | Feed outlet via same price truth | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Fallback bound | 0.8 fallback, not full malting price | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Ledger charge | Recovery posts once | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Double-restore blocked | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Heat residual | Heat damage share never erased | src/farmbench/engine/drying.ts#cropHeatDamageShare (source-verified) |
| Shrink residual | Shrink never refunded | src/farmbench/engine/drying.ts#grainNightShrinkLoss (source-verified) |
| Premium bar | Malting gate never bypassed by recovery | src/farmbench/engine/crop-quality.ts#maltingBarleyQuality (source-verified) |

Verdict: **Pass** — paid bounded recovery live; premium never freely restored.
Evidence class: **source-verified**.
