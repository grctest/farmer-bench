# Findings and fixes — Co-op and price-hedging farmer

Current-source findings re-derived by direct reads. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Open findings

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F21-03 | Low | 5 Negotiation and sale | `settle_negotiated_sale` computes quantity as `acceptedOffer.quantity` when present, otherwise `numberArg(input, 'quantity', lot.quantity)`. An accepted offer without a persisted quantity leaves sale size caller-controlled (bounded by the lot). | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries (settle_negotiated_sale); src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand | Require the accepted offer to carry a positive quantity and reject when absent, or derive quantity solely from the persisted lot. | Settle an offer with a persisted quantity and assert cash equals agreed price times that quantity. | Supply a caller quantity larger than the accepted offer and assert rejection. |

## Resolved since the prior audit (no longer reproduce)

- **F21-01 (was Medium) — FIXED (source-verified).** `advanced-systems.ts#roll_forward_contract` still reads `feeCentsPerUnit`, but it flows into `marketing-contracts.ts#contractRollOutcome`, whose `publishedFeePerUnit` is `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, validated against `CONTRACT_FEE_BANDS.htaRoll` and flagged `ignoredFeeOverride` for out-of-band values. A zero or below-band caller fee no longer avoids the published carry cost.
- **F21-02 (was Medium) — FIXED (source-verified).** `cancel_forward_contract` passes `cancelFeeCents` to `contractCancelOutcome`, which defaults to `htaShortfallCancellationFeeCentsPerBu() * quantity` and ignores out-of-band overrides within `CONTRACT_FEE_BANDS.htaShortfallCancellation`.

## Historical / remediated leads (not current findings)

- Prior V21-01 is remediated: `open_negotiation` derives the fair-price base from engine state/catalog and `settle_negotiated_sale` validates the agreed price against the engine-mark band before selling.
- Co-op capital calls are scheduled and visible on the payable wall via `upcomingObligationItems`; no deadline gap was found in the co-op path.
