# Stage 12 - Unsellable and failed output

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A potato lot can fail the contract gate, be downgraded for bruising/blight, rot past its holding window or be rejected at the specialty buyer. The benchmark must define the fallback: a lower-grade sale, 0.8 when no buyer is signed, diversion to feed or cull, and a hard stop where nothing can be sold rather than a cash mint. The contract mode, blight/storability, storage aging and invariants together must stop a rejected lot becoming cash or being sold twice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Contract gate and strict refusal | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`contractSaleMode`), `#noContractRefusal` (`enablingTool: sign_forward_contract`) | source-verified |
| 0.8 fallback priced at harvest | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `#contractSettlementMode`; `crop-completion-harvest.ts` | source-verified |
| Grade downgrade | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `#advanceStoredCropQuality`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Blight and rot | `potatoBlightPressure`, `potatoCellarRotSharePct`, cellar multiplier | source-verified |
| No double sale | lot consumed once (`consumeInventoryQuantity`); once-keyed ledger (`src/farmbench/engine/ledger.ts#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`); ticket id replay guard in `src/farmbench/engine/elevator.ts` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Disposal | `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`; value-added disposal tools | source-verified |

## End-to-end trace

- **Public tool/action:** sale tools; `manage_storage`; disposal tools.
- **Schema/registration/availability:** relevant registry groups.
- **Handler:** sale handlers ask the shared price first; refusal returns zero payable with no state change.
- **Engine mutation:** none on refusal; lot consumed and cash posted on success.
- **Scheduler/Night caller:** `market-system`; `finance-night`.
- **Persisted state/invariants:** lot and ledger; once keys.
- **Observation/alert:** refusal reason and enabling tool.
- **Ledger/NAV settlement:** refused lots post nothing.

## Discrepancies

- **POT-10 (Low):** for a strict-contract crop the 0.8 harvest fallback cannot actually be sold; the hard stop is explicit but the two authorities disagree.
- No cash-mint path for a rejected lot was found.
