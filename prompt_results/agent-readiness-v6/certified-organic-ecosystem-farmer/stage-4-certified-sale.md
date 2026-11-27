# Stage 4 — Certified sale

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `sell_spot`, `sell_direct`, `settle_elevator`, specialty and livestock outlets — one registration each (source-verified) |
| Reachable | Pass | Graded lot, buyer standing, channel and certification prerequisites (source-verified) |
| Executed | Pass | `resolveCertificationSale` called by `markets.ts:609`, `market-channels.ts:916`, `markets-tool-sell-spot.ts:336`, `logistics.ts:1708`, `markets-specialty.ts:1710`, `livestock-sales.ts:716` (source-verified) |
| Effective | Pass | Premium uses `requireRecords:true`; caller prices rejected (`INVALID_SALE`) (source-verified) |
| Observable/recoverable | Pass | `premiumWithheldReason`, `recordsIncompleteApplicationIds`, fraud/suspension outcomes (source-verified) |
| Settled/durable | Pass | One ledger posting per sale; `recordViolation` adapter suspends on seeded fraud (source-verified) |
| Repeatable/economical | Pass | Premium re-derived per sale from active certifications and records (source-verified) |

## Trace

`resolveCertificationSale` (`engine/certifications.ts:884`) computes `eligiblePremiumPct` and the payable `premiumPct` with `requireRecords: true` (`:957-961`), so an incomplete records set withholds the premium. `certificationRecordsComplete` (`:443`) is the single gate; `certificationAuditFires` seeds a fraud draw that suspends via `recordViolation`. `settledLotPriceCents` (`market-sale-paths.ts:205`) derives base price from catalog/grade/state, and each named outlet rejects caller price arguments. No runtime probe was run.
