# Findings and fixes — Co-op and price-hedging farmer

Current-source, source-verified findings. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F21-03 | Low | 5 Negotiation and sale | `settle_negotiated_sale` computes quantity as `acceptedOffer.quantity` when present, otherwise `numberArg(input, 'quantity', lot.quantity)`. An accepted offer without a persisted quantity leaves sale size caller-controlled (bounded by the lot). | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries (settle_negotiated_sale); src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand | Require the accepted offer to carry a positive quantity and reject settlement when absent, or derive quantity solely from the persisted lot. | Settle an offer with a persisted quantity and assert cash equals agreed price times that quantity. | Supply a caller quantity larger than the accepted offer and assert rejection. |

## Resolved since the prior audit (fixed in current source)

- **F21-01 (roll fee, was Medium) — FIXED (source-verified).** `advanced-systems.ts#roll_forward_contract` still reads `feeCentsPerUnit`, but it now flows into `marketing-contracts.ts#contractRollOutcome`, whose `publishedFeePerUnit` is `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` and which ignores caller values outside `CONTRACT_FEE_BANDS.htaRoll` (`ignoredFeeOverride`). A zero or below-band caller fee no longer avoids the published carry cost.
- **F21-02 (cancel fee, was Medium) — FIXED (source-verified).** `cancel_forward_contract` passes `cancelFeeCents` to `contractCancelOutcome`, which defaults to `htaShortfallCancellationFeeCentsPerBu() * quantity` and ignores out-of-band overrides within `CONTRACT_FEE_BANDS.htaShortfallCancellation`. Explicit fix observed in current source (introduced in commit `aa767e5f3`).

## Historical / remediated leads (not current findings)

- Prior finding V21-01 is remediated: `open_negotiation` derives the fair-price base from engine state/catalog and ignores caller `fairPriceCents`; `settle_negotiated_sale` validates the agreed price against the engine-mark band before selling.
- Co-op capital calls are scheduled and visible on the payable wall via `upcomingObligationItems`; no deadline gap was found in the co-op path.
