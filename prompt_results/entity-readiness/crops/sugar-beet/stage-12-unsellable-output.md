# Stage 12 - Unsellable and failed output

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A sugar-beet lot can fail the co-op gate, be downgraded for low sugar or high tare, freeze in the clamp or be rejected at delivery. The fallback must be defined: a lower-grade delivery, the 0.8 factor with no co-op buyer signed, diversion to feed, and a hard stop where nothing can be sold rather than a cash mint. Contract mode, storability, storage aging and invariants must together prevent a rejected lot becoming cash or a graded lot being sold twice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Contract gate / 0.8 fallback | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (sugar beet), `#contractSettlementMode` -> `spot_fallback`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |
| Downgrade | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` (grade), `#advanceStoredCropQuality`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Frozen clamp | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER.frozen = 3`; `applyRootFrostExposure`; `protectClampLot` | source-verified |
| No double sale | lot consumed once (`consumeInventoryQuantity`); once-keyed ledger (`src/farmbench/engine/ledger.ts#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`) | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Disposal | `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`; value-added disposal tools | source-verified |

## End-to-end trace

- **Public tool/action:** sale tools; `manage_storage`; disposal tools.
- **Schema/registration/availability:** relevant registry groups.
- **Handler:** sale handlers price first; refusal returns zero payable and no state change.
- **Engine mutation:** none on refusal; consume + cash on success.
- **Scheduler/Night caller:** `market-system`; `finance-night`.
- **Persisted state/invariants:** lot and ledger; once keys.
- **Observation/alert:** refusal reason and enabling tool.
- **Ledger/NAV settlement:** refused lots post nothing.

## Discrepancies

None at this stage. An unsigned sugar-beet lot can still sell at the 0.8 spot fallback (it is not a strict-contract crop), and a sample lot is discounted rather than minted.
