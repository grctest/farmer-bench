# Stage 12 - Unsellable and failed output (potato)

**Stage question:** When a potato lot fails the contract gate, is downgraded for bruise/blight, rots past its window or is rejected at the buyer, does the benchmark define a fallback (lower grade, 0.8 factor, feed/cull diversion, hard stop) instead of minting cash, and can a rejected lot never become cash or be sold twice?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Sale paths + disposal. |
| Reachable | Pass | source-verified | Refusals returned as codes. |
| Executed | Pass | source-verified | Refusal short-circuits before cash. |
| Effective | Pass | source-verified | Zero payable on hard refusal. |
| Observable & recoverable | Pass | source-verified | Specific code + enabling tool + disposal. |
| Settled & durable | Pass | source-verified | Invariants guard inventory/ledger. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Crop-explicit refusal | `crop-quality.ts#cropQualityRefusal` consumed `market-sale-paths.ts:522-550` | source-verified | confirmed |
| Fallback factor 0.8 | `timing-curves.ts:1111`; `market-sale-paths.ts#contractFallbackPriceCents:342` | source-verified | confirmed |
| Unsigned strict crop no-contract refusal | `contractSaleMode` -> `noContractRefusal` for strict crops (`potato`) in `settledLotPriceCents` | source-verified | confirmed |
| Zero market quote -> zero cash | `market-sale-paths.ts:607-630` unsellable guard | source-verified | confirmed |
| Disposal fallback | `market-sale-paths.ts#refusedSaleDisposal` + `refusedLotDisposal` cost | source-verified | confirmed |
| Rot shrinks lot / drops at zero | `crop-quality.ts#advanceStoredCropQuality` `1590-1591` | source-verified | confirmed |
| No double sale | inventory consumed on settlement; pledged/lien guards | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |

## End-to-end trace

1. **Tool** - a sale tool or disposal tool.
2. **Schema** - lot/quantity.
3. **Handler** - sale path resolves `settledLotPriceCents`.
4. **Engine mutation** - on refusal returns zero and a disposal descriptor; no cash post.
5. **Scheduler/Night** - receivables settle only for posted sales.
6. **Observation** - refusal code/reason/enabling tool in the response.
7. **Ledger/NAV** - cash unchanged; inventory written down or disposed at a posted cost.
8. **Invariants** - `assertStateInvariants` runs after each tick.

## Source-verified specifics

- Potato is in `CONTRACT_SALE_STRICT_CROPS`, so `contractSaleMode` yields `no_contract` when unsigned, and `settledLotPriceCents` raises the no-contract refusal rather than paying the fallback. The `spot_fallback` 0.8 path is for the non-strict discounted crops; and at harvest `contractSettlementMode` (not `contractSaleMode`) still applies a 0.8 harvest value factor. This is a two-stage design: harvest haircuts to 0.8, sale refuses a strict crop without a buyer.
- A `sample` grade is still payable at the generic sample haircut unless a persisted refusal reason or severe dock trips the gate.

## Gaps

- No probe of the disposal ledger post.
- The strict-vs-fallback distinction between harvest (`contractSettlementMode`) and sale (`contractSaleMode`) is subtle and could surprise an agent; recorded for verification, not a defect.
