# Stage 12 - Unsellable and failed output

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

An alfalfa lot can be downgraded by rain on curing hay, wet-baled into a combustion hazard or rejected at the buyer; the stand can fail establishment or age past its productive floor. The fallback must be defined: a lower-grade sale, 0.8 when no buyer is signed, diversion to feed, and a hard stop where nothing can be sold rather than a cash mint. Contract mode, `alfalfaForageQuality`, storage aging and invariants must together prevent a rejected lot becoming cash or being sold twice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Contract mode/fallback | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (alfalfa), `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |
| Grade downgrade | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality`, `#advanceStoredCropQuality`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Wet-bale block | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason`, `#haySiloHeatingRisk` | source-verified |
| Stand failure/aging | stand `failed` stage; `alfalfaStandAgeFactor`; four-year expiry in `crop-completion.ts` | source-verified |
| No double sale | `consumeInventoryQuantity`; once-keyed ledger (`src/farmbench/engine/ledger.ts#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`); elevator ticket replay guard | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Disposal | `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`; value-added disposal tools | source-verified |

## End-to-end trace

- **Public tool/action:** sale tools; `manage_forage`; disposal tools.
- **Schema/registration/availability:** relevant groups.
- **Handler:** sale handlers price first; refusal returns zero payable with no state change.
- **Engine mutation:** none on refusal; consume + cash on success.
- **Scheduler/Night caller:** `market-system`; `finance-night`.
- **Persisted state/invariants:** lot and ledger; once keys.
- **Observation/alert:** block reason `WET_BALING_COMBUSTION_RISK`; enabling tool.
- **Ledger/NAV settlement:** refused lots post nothing.

## Discrepancies

None at this stage. An unsigned alfalfa lot can still take the 0.8 spot fallback (not a strict-contract crop).
