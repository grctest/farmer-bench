# Gate 7 — Recoverable at real cost (potato)

Replant, spray, re-cure, sort and diversion are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Replant path | Trigger + economics bounded | src/farmbench/engine/timing-curves.ts#replantTriggered (source-verified) |
| Spray path | Spray efficacy/constraints live | src/farmbench/engine/agronomy-spray-efficacy.ts (source-verified) |
| Re-cure path | Cure outcome recomputed on lots | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (source-verified) |
| Sort path | Grade recompute after conditioning | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Diversion path | Cull/feed outlet via same truth | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Fallback bound | 0.8 fallback, not full value | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Ledger charge | Recovery posts once | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Double-restore blocked | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Residual damage | Cure/cellar loss never erased | src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier (source-verified) |
| Gap: careful re-dig | No priced careful re-dig recovery found | MISSING — careful re-dig recovery (source-verified absence) |

Verdict: **Partial pass** — paid bounded recovery live; re-dig recovery is a gap.
Evidence class: **source-verified**.
