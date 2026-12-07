# Stage 12 — Unsellable and failed output (barley)

**Stage question:** When a barley lot fails the 15% severe gate, loses malting grade on protein/moisture/germination/quality, or is rejected for Fusarium/DON, does the benchmark define a feed fallback rather than minting cash, and prevent double sale?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Sale, drying and disposal tools registered. |
| Reachable | ✔ | source-verified | Failed lot in inventory. |
| Executed | ✔ | source-verified | Refusal matrix runs in settlement. |
| Effective | ✔ | source-verified | Zero payable + disposal, or feed grade. |
| Observable & recoverable | ✔ | source-verified | Codes specific. |
| Settled & durable | ✔ | source-verified | No cash mint on refusal. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

Sale → `assertLotSaleable` (`elevator.ts:456`) → `settledLotPriceCents` (`market-sale-paths.ts:474`) → `cropQualityRefusal` (protein/moisture/germination/DON) → `refusedSaleDisposal` (`:238`) → no credit; lot remains for feed/drying.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Severe gate | `src/farmbench/engine/elevator.ts:394/456` | source-verified | Present |
| Contract fallback mode | `src/farmbench/engine/timing-curves.ts:1102` | source-verified | Present |
| Fallback factor 0.8 | `src/farmbench/engine/timing-curves.ts:1111` | source-verified | Present |
| DON refusal to sample | `src/farmbench/engine/market-sale-paths.ts:509-519` | source-verified | Present |
| Germination <95 → feed | `src/farmbench/engine/market-sale-paths.ts:512` | source-verified | Present |
| Malting programme traps | `src/farmbench/engine/specialty-contracts.ts:735` | source-verified | Present |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Present |

## Source-verified specifics

- A Fusarium/DON-rejected lot cannot be paid at the malting price: `settledLotPriceCents` resolves grade to `sample` when `donRiskPct >= MALTING_DON_REJECT_RISK_PCT` (50), before any premium.
- A malting lot with germination <95 is forced to `feed` at settlement.
- Without a buyer, barley settles at 0.8× spot/feed; no hard no-sale.

## Gaps

- Because malting grade is already lost at harvest (B-01), the "rejected malting lot" path is mostly exercised as feed from the start.
- Double-sale prevention is lot consumption + invariants, source-verified only.
