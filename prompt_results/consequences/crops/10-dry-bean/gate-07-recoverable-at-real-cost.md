# Gate 7 — Recoverable at real cost (dry bean)

Re-drying, aeration, reconditioning and diversion are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Re-dry path | Drying estimate + batch planner live | src/farmbench/engine/drying.ts#estimateDrying (source-verified) |
| Heat-recovery bound | One bounded recovery step | src/farmbench/engine/drying.ts#clampDryBeanHeatRecovery (source-verified) |
| Recovery consumer | Recovery clamp consumed in drying flow | src/farmbench/engine/drying.ts (source-verified, calls `clampDryBeanHeatRecovery`) |
| Replant path | Replant trigger + economics | src/farmbench/engine/timing-curves.ts#replantTriggered (source-verified) |
| Re-grade path | Stored-grade recompute after conditioning | src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays (source-verified) |
| Diversion path | Feed/diversion outlets live | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Ledger charge | Recovery posts once | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Double-restore blocked | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Fallback bound | Fallback pays 0.8, not full value | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Residual damage | Heat/shatter loss never fully erased | src/farmbench/engine/drying.ts#cropHeatDamageShare (source-verified) |

Verdict: **Pass** — paid bounded recovery is live with residual damage.
Evidence class: **source-verified**.
