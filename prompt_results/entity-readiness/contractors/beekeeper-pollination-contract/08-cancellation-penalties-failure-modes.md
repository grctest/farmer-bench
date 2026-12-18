# Stage 8 - Cancellation, penalties and failure modes

**Gate (Recoverable/Effective):** cancelling or lapsing returns colonies to on-farm contribution, a missed or failed acceptance has a defined fee outcome, rejection codes are specific and recoverable, and no path charges the contract without either placing colonies or a defined fallback.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cancel releases colonies | The contract is removed and seams for its colony ids are filtered out (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:287-290`, `:331-333`); `effectiveHives` then counts them again | source-verified |
| Cancel refunds the posted deposit once | Refund posts `custom_work` debit / cash credit under `pollinationDepositRefundOnceKey`, with the posted cents read back from the ledger (`registry-apiary-contracts.ts:291-344`; `src/farmbench/engine/apiary-booking-fee.ts:41-66`) | source-verified |
| Cancellation fee policy is explicit | Result reports `cancellationFeeCents: 0` and a `feePolicy` of `deposit_refunded` or `none` (`registry-apiary-contracts.ts:336-343`); `cancelFeeCents` input is never read | source-verified |
| Cancel is window-gated | Refuses unless `clock.yearIndex === contract.yearIndex` and `clock.day < contract.endDay` (`registry-apiary-contracts.ts:273-286`) | source-verified |
| A next-year contract cannot be cancelled in its signing year | Its `yearIndex` is the following year, so the year-equality gate returns `POLLINATION_WINDOW_ELAPSED` until that year starts (`registry-apiary-contracts.ts:273-286`), while sale/split refuse the reserved colonies in the meantime (`src/farmbench/engine/bees.ts:2085-2091`; `registry-livestock-bees-actions.ts:993-1001`) | source-verified |
| Pre-existing seam data is destroyed on cancel | The filter removes the whole seam record (`siteKind`, `standId`, `standPlanId`, capacities, buyer channel), not only the contract-added `fieldId` (`registry-apiary-contracts.ts:287-290`) | source-verified |
| Rejection codes are specific | `POLLINATION_WINDOW_ELAPSED`, `STALE_OFFER`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`, `DUPLICATE_YEAR`, `INSUFFICIENT_FUNDS`, `NOT_FOUND`, `VALIDATION_ERROR` (`registry-apiary-contracts.ts:255-466`); all are registered result codes (`src/farmbench/tools/tool-codes.ts:31-35`, `:188-189`) | source-verified |
| Retry after stale offer is actionable | `STALE_OFFER` returns `freshOfferId` and a retry reason (`registry-apiary-contracts.ts:361-379`) | source-verified |
| Failed acceptance is atomic | Every rejection returns the input `state` unchanged; the deposit is posted only on the success path (`:346-578`) | source-verified |
| A defined fallback exists when no colony delivers | Booking settlement is `fee x colonyIds.length x 0.25` (`:1805-1809`; `src/farmbench/engine/apiary-booking-fee.ts:4`) | source-verified |
| Lapse outcome | No explicit lapse path exists: an accepted contract stays until `endDay` Night settlement, winter-loss reconciliation, or manual cancel. If the run ends first, no outcome is recorded | source-verified |
| Winter loss cancels and refunds | `reconcileApiaryContractsAfterColonyLoss` filters accepted contracts naming removed colonies, refunds once and emits `APIARY_CONTRACT_CANCELLED` (`src/farmbench/engine/bees.ts:984-1049`, `:1890-1908`) | source-verified |
| Settlement can pay less than the deposit with no clawback | `nightPayable = max(0, settlement - deposit)` while `settlementCents` persists the smaller delivery figure (`src/farmbench/engine/bees.ts:1800-1818`, `:1844-1876`) | source-verified |
| A cancelled offer stays advertised but cannot be rebooked | The deposit once-key is `year + field` and survives cancellation (`src/farmbench/engine/apiary-booking-fee.ts:31-34`); `pollinationOffers` regenerates the same offer (`registry-apiary-contracts.ts:168-175`); accept returns `DUPLICATE_YEAR` (`:452-466`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=cancel_contract` (`contractId`; legacy `contract_id` alias) and `action=accept_contract`.
- **Registration and availability predicate:** `manage_bees`, `M/A/E`, no state gate.
- **Handler:** `manageApiaryContracts` (`registry-apiary-contracts.ts:255-345` cancel; `:346-578` accept).
- **Engine mutation:** cancel removes the contract and seams and posts the refund; accept writes the contract/seams/deposit.
- **Scheduler/Night caller:** settlement and winter-loss reconciliation in `createApiarySystem` (`src/farmbench/engine/bees.ts:1559-2048`).
- **Persisted state and invariants:** `apiaryContracts`, `apiarySeams`, retained deposit/refund/settlement once-keys in the ledger; `assertApiaryContracts`.
- **Observation/alert:** cancel result data; `APIARY_CONTRACT_CANCELLED` notice; no settlement notice.
- **Ledger/NAV settlement:** refund at cancel; settlement or booking at `endDay`; no clawback of an over-paid deposit.
- **Exact source symbols:** `pollinationDepositOnceKey`, `pollinationDepositRefundOnceKey`, `pollinationSettlementOnceKey`, `pollinationDepositPostedCents`, `reconcileApiaryContractsAfterColonyLoss`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** Cancellation is a real, once-keyed refund that returns the colonies to the pool, and every rejection is atomic with a specific code. The recovery path is incomplete: a contract signed for next year cannot be cancelled until next year (BEE-H6), cancellation wipes pre-existing seam details (BEE-M3), an under-delivering settlement is recorded below what was actually paid with no clawback (BEE-M11), and a cancelled offer remains listed but can never be accepted again (BEE-M12).
