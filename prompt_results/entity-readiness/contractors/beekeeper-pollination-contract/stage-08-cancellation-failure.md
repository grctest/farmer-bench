# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Fully functional** for cancellation (the deposit is reversed exactly once); BEE-03 covers the failure settlement.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Cancel returns colonies to on-farm contribution | seams for the contract's colonies are removed | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:286-300` |
| Deposit reversed once | refund posts `custom_work` debit / cash credit under `pollinationDepositRefundOnceKey` | source-verified: `registry-apiary-contracts.ts:301-330`; `src/farmbench/engine/apiary-booking-fee.ts:36-48` |
| Fee outcome defined and disclosed | payload reports `cancellationFeeCents: 0`, `feePolicy`, `refundedCents` | source-verified: `registry-apiary-contracts.ts:330-338` |
| Cannot cancel after endDay | `POLLINATION_WINDOW_ELAPSED` | source-verified: `registry-apiary-contracts.ts:271-285` |
| Cannot cancel a settled contract | `VALIDATION_ERROR` when status is not accepted | source-verified: `registry-apiary-contracts.ts:264-271` |
| Rejection codes specific | `NOT_FOUND`, `POLLINATION_WINDOW_ELAPSED`, `VALIDATION_ERROR`, `NO_LIVING_COLONIES`, `OVER_CAPACITY`, `DUPLICATE_YEAR`, `STALE_OFFER` | source-verified: `registry-apiary-contracts.ts:212-581` |
| No path charges without placing colonies or a fallback | the only charge is the 25% deposit, reversed on cancel; the failed-delivery fallback keeps it (BEE-03) | source-verified: `bees.ts:1780-1795` |
| Colony loss reconciles contracts | a contract naming a lost colony is cancelled with a refund notice | source-verified: `bees.ts:990-1060` |
