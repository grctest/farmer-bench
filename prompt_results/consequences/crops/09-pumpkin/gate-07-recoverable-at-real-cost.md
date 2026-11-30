# Gate 7 — Recoverable at real cost (pumpkin)

Replant, salvage, sort, re-cool and diversion are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Replant trigger | Replant decision helper exists | src/farmbench/engine/timing-curves.ts#replantTriggered (source-verified) |
| Replant economics | Replant cost/benefit bounded | src/farmbench/engine/timing-curves.ts#replantEconomics (source-verified) |
| Re-harvest path | Harvest can be re-queued via work orders | src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop (source-verified) |
| Holding correction | Re-cool via storage tools rewrites lot quality once | src/farmbench/tools/registry/storage.ts (source-verified) |
| Heat-recovery bound | Recovery helpers bound to one step | src/farmbench/engine/drying.ts#clampDryBeanHeatRecovery (source-verified, pattern) |
| Diversion path | Feed/diversion outlets consume same grade truth | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Contract fallback | Fallback pays 0.8 factor, not full value | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Ledger charge | Recovery posts exactly once via ledger | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Invariants block double-restore | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Gap: salvage pricing | No pumpkin frost-salvage price ladder found | MISSING — frost-salvage price ladder (source-verified absence) |

Verdict: **Partial pass** — paid bounded recovery is live; frost-salvage pricing is a gap.
Evidence class: **source-verified**.
