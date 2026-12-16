# Stage 3 — Pricing and settlement math (forward contract)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Engine offer | `forwardOfferPriceCents(spotPrice)` = spot × (1 + published premium bps) | Pass |
| Basis bounded | Caller basis clamped to `±FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu`; clamped values echoed in `ignoredArgs` | Pass |
| Floor bounded | Caller min-price floor clamped to the published band around the offer; clamped values echoed | Pass |
| No market quote | `NO_MARKET_QUOTE`; a caller base price cannot substitute | Pass |
| Settlement price | `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` at delivery, not a caller mark; forward price not truncated to the collapsed spot | Pass |
| Settlement totals | `settlementCents = revenueCents − penaltyCents`, safe-integer checked; receipt written | Pass |
| Buyback lien | `BUYBACK-<id>` payable is posted **and paid**, then a `contract_buyback_lien` scheduled item is also appended | **Gap (FWD-A)** |

Finding **FWD-A** (Medium): `contract_buyback_lien` is created at `src/farmbench/engine/marketing-contracts.ts:1414` but no consumer exists anywhere in `src/farmbench` (grep). The cash penalty was already paid, so the scheduled lien is either a phantom obligation (if listed as payable) or dead state; if a future consumer pays it, the penalty double-charges. Fix: either remove the scheduled item or make it the single settlement authority (post payable, do not pay immediately). Positive regression: a shortfall charges the penalty exactly once. Negative: no orphan scheduled item remains after settlement.
