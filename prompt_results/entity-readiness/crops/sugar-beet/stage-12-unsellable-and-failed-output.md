# Stage 12 - Unsellable and failed output (sugar beet)

**Stage question:** When a sugar-beet lot fails the coop gate, is downgraded for low sugar/high tare, freezes in the clamp or is rejected at delivery, does the benchmark define a fallback (lower-grade delivery, 0.8 factor, feed diversion, hard stop) instead of minting cash, and can a rejected lot never become cash or be sold twice?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Sale + disposal paths. |
| Reachable | Pass | source-verified | Refusals returned as codes. |
| Executed | Pass | source-verified | Refusal short-circuits before cash. |
| Effective | Pass | source-verified | Zero payable on hard refusal; 0.8 fallback otherwise. |
| Observable & recoverable | Pass | source-verified | Specific code + enabling tool + disposal. |
| Settled & durable | Pass | source-verified | Invariants guard inventory/ledger. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

- Crop-explicit refusal: `crop-quality.ts#cropQualityRefusal` via `market-sale-paths.ts:522-550`.
- Fallback factor: `timing-curves.ts:1111`; `contractFallbackPriceCents` (`market-sale-paths.ts:342`).
- Non-strict fallback: `contractSaleMode` -> `spot_fallback` for sugar beet (not `no_contract`), reflected in the 0.8 book factor comment (`market-sale-paths.ts:655`).
- Zero market quote -> zero cash: `market-sale-paths.ts:607-630`.
- Disposal: `#refusedSaleDisposal` + `refusedLotDisposal` cost.
- Frozen clamp: `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER.frozen = 3`; `rootFrostExposureLossPct`.
- Rot past window: `advanceStoredCropQuality` drops zero-quantity lots (`1590-1591`).
- No double sale: inventory consumed on settlement; lien/pledge guards.
- Invariants: `state/invariants.ts#assertStateInvariants`.

## End-to-end trace

1. **Tool** - sale or disposal tool.
2. **Schema** - lot/quantity.
3. **Handler** - resolves `settledLotPriceCents`.
4. **Engine mutation** - refusal returns zero + disposal; no cash post.
5. **Scheduler/Night** - receivables only for posted sales.
6. **Observation** - code/reason/enabling tool.
7. **Ledger/NAV** - cash unchanged; inventory written down or disposed at posted cost.
8. **Invariants** - `assertStateInvariants` per tick.

## Source-verified specifics

- Unlike potato, sugar beet is not a strict-contract crop: an unsigned lot settles at the 0.8 spot/feed fallback rather than being refused (`contractSaleMode` / `CONTRACT_FALLBACK_AUTHORISED_CROPS`). A1 sample-grade lot still takes the sample 0.15 haircut.
- A frozen clamp triples monthly loss and sucrose decay, so a frozen lot can regrade to sample before delivery; the sample haircut then reduces cash.

## Gaps

- No probe of the disposal ledger post or of a frozen-clamp lot's realised price.
- The interplay between the 0.8 fallback (non-strict) and SB-01 (value factor capped) means an unsigned high-sugar lot and an unsigned average lot can earn nearly the same cash; recorded under SB-01.
