# Stage 6 — Marketing

Verdict: **Partially functional** (outlets wired; spoiled-lot parity fails at specialty).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `sell_product`, `sell_direct`, `place_limit_order` (`markets.ts`), `sell_direct`/CSA (`market-channels.ts`), specialty tools (`markets-specialty.ts`) — one entry each (source-verified) |
| Reachable | Pass | Graded lot, buyer standing, direct capacity, lien release, identity gates (source-verified) |
| Executed | Pass | `finishedGoodSaleGate` called by `markets.ts:171`, `market-channels.ts:675`, `markets-specialty.ts:995`, `market-system.ts:1180` (source-verified) |
| Effective | Pass | `finishedGoodPriceCentsPerKg` engine price; caller price keys rejected; `settleDueCollections` live at `marketing-contracts.ts:944` (source-verified) |
| Observable/recoverable | Pass | Specific codes `EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `SALE_REQUIRES_LIEN_RELEASE` (source-verified) |
| Settled/durable | Pass | Cash/receivables posted once; `identityPreservedSettlementCents` live at `markets-specialty.ts:1380` (source-verified) |
| Repeatable/economical | Fail (parity) | Specialty outlet has no spoilage rejection (F10-01) |

## Trace

`finishedGoodSaleGate` (`value-added-processing.ts:417`) checks traceability and withdrawal only. `markets.ts` (`:145-148`) and `market-channels.ts` (`:661-664`) add a `batch.spoiled` check returning `EXPIRED_PRODUCT`; `markets-specialty.ts` (`:994-1014`) calls only the shared gate and can settle a spoiled lot. `signForwardContract` (`marketing-contracts.ts:398`) uses `FORWARD_PREMIUM_BPS = 450`, `identityPreservedSettlementCents` (`:323`) uses state-derived IP evidence, `cleanoutComplete` (`:247`) and `refugeComplianceMet` (`:378`) have live callers, and `directCapacityRemaining` gates `sell_direct`. Findings **F10-01 (High)** and **F10-02 (Medium)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
