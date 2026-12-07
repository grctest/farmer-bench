# Stage 12 — Unsellable and failed output

**Stage question:** When an alfalfa lot is downgraded, wet-baled, rejected, or the stand fails/ages out, is there a defined fallback (lower grade, 0.8 contract fallback, feed diversion, hard stop) rather than a cash mint or double sale?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Contract fallback mode | `src/farmbench/engine/market-sale-paths.ts` `contractSettlementMode`; `timing-curves.ts` `CONTRACT_FALLBACK_FACTOR` | source-verified | confirmed |
| Refused sale → zero price + disposal | `market-sale-paths.ts:583-605` (`unsellableCropRefusal`, `refusedSaleDisposal`) | source-verified | confirmed |
| Wet bale refusal | `forage.ts:325-347` (`forageLotSaleBlockReason`) | source-verified | confirmed |
| Grade degradation on storage | `crop-quality.ts:1340-1350` (regrade to sample/US No.2) | source-verified | confirmed |
| Stand age floor 0.65 | `crop-quality.ts:592-595` | source-verified | confirmed |
| Stand failure state | `phenology.ts` `stage:'failed'`; `forageMixBiomassKgHa` returns 0 when failed (`phenology.ts:534`) | source-verified | confirmed |
| Invariants guard state | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| No double sale of a graded lot | lot consumption / `hasHaulReceipt` / depletion marks | source-verified | partially confirmed |

## Full trace

Down-graded lot → `settledLotPriceCents` refusal matrix → `saleRefusalFor`/`noContractRefusal` → 0.8 fallback or zero-price disposal → ledger/NAV. Failed stand → `stage:'failed'` → no further yield.

## Source-verified specifics

- A refused lot settles at zero payable with a shared disposal fallback, so a rejected lot cannot become cash.
- A wet bale is refused at both baling and sale, so it cannot be sold as sound hay.
- Stand age decays to a floor, so an aged stand cannot be valued as fresh.

## Gaps

- Feed diversion of a failed alfalfa lot was not traced to a concrete tool.
- Double-sale prevention rests on lot depletion/consumption guards that were not exhaustively proven for hay.
- No runtime probe.
