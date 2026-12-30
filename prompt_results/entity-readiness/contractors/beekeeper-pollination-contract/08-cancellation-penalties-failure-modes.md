# 08 — Cancellation, penalties and failure modes

## Scope

Cancelling/lapsing returns colonies to on-farm contribution; a missed/failed acceptance has a defined fee outcome; specific recoverable rejection codes; no path charges without placing colonies or a defined fallback.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Cancel action | `manageApiaryContracts` `cancel_contract` → filters out the contract, releases seam `fieldId` (keeps seam details), refunds posted deposit once | source-verified |
| Cancel after window | `POLLINATION_WINDOW_ELAPSED` when `yearIndex < clock.yearIndex` or current year `day >= endDay` | source-verified |
| Cancel settled | `VALIDATION_ERROR` "already settled" | source-verified |
| Cancellation fee | `cancellationFeeCents: 0`, `feePolicy: refund.posted ? 'deposit_refunded' : 'none'`; caller `cancelFeeCents` echoed in `ignoredArgs` | source-verified |
| Rejection codes registered | `NO_LIVING_COLONIES`, `OVER_CAPACITY`, `DUPLICATE_YEAR`, `POLLINATION_WINDOW_ELAPSED`, `STALE_OFFER` in `tool-codes.ts`, rejected status | source-verified |
| Colony loss reconciliation | `src/farmbench/engine/bees.ts#reconcileApiaryContractsAfterColonyLoss` cancels accepted contracts naming a lost colony, releases seams, refunds deposit once, emits `APIARY_CONTRACT_CANCELLED` | source-verified |
| No-delivery settlement | `createApiarySystem`: `fulfilledColonies === 0` → `settlementKind: 'booking'`, `settlementCents = round(feeCentsPerHive * colonyIds.length * 0.25)` (record only for internal) | source-verified |
| Reserve blocks sale/dispose | `src/farmbench/engine/bees.ts#disposeColony` / `#sellHiveColony` return `CONTRACT_REVIEW_REQUIRED` for reserved colonies | source-verified |
| Cancel-then-reaccept | deposit once-key survives cancellation → same offer cannot be re-accepted that year (`DUPLICATE_YEAR`) | source-verified |
| Fallback fee when no delivery | `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts`) | source-verified |

## Trace

`cancel_contract` removes the accepted contract, strips `fieldId` from the seam (dropping a bare seam), and refunds any posted deposit once. A contract whose colony is lost is reconciled the same way at Night with an `APIARY_CONTRACT_CANCELLED` notice. Rejection codes are specific; the handler never charges the caller without a defined denominator. The one recoverability friction is that a cancelled offer's deposit once-key is retained, so the same year/field offer cannot be re-accepted after cancellation.

## Verdict

**Functional** (source-only). Cancellation, loss reconciliation and rejection taxonomy are coherent. Note the booking-fee path is only reachable for hand-injected non-internal contracts.

## Findings

- **F-01 (High)** feeds into this stage: the "fee outcome" is always 0 in the reachable flow.
- **F-08 (Low)** — cancelling a contract cannot be undone for the same year because the offer identity's deposit once-key is retained; the agent must wait for a new year.
