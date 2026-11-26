# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional.** Rejections are structured but generic, and there is no cancellation action; colonies are released only when settlement flips status at `endDay`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Cancelling/lapsing returns colonies to on-farm contribution | source-verified | No cancel action exists (`manageApiaryContracts` actions: inspect/offers/accept only — `:192,199,228,325`); release occurs when `status` becomes `settled` and window ends (`activePollinationContractColonyIds` `bees.ts:559-575`) | PARTIAL (automatic only at endDay) |
| Missed/failed acceptance has a defined fee outcome | source-verified | No fee on rejections (unchanged state); booking-fee fallback at settlement (`settlementKind:'booking'`, `bees.ts:1370,1376-1380`) | PARTIAL |
| Rejection code: no living colonies | source-verified | `VALIDATION_ERROR` with `availableHives` (`registry-apiary-contracts.ts:277-283`) | PASS (generic code) |
| Rejection code: over capacity | source-verified | `VALIDATION_ERROR` with `maxHives` (`:253-259`) | PASS (generic code) |
| Rejection code: duplicate year | source-verified | Offer for used year not regenerated → `pollination offer is unavailable` (`:233-244`) | PARTIAL (generic) |
| Rejection code: wrong phase | source-verified | Dispatcher phase tool-set rejection, not contract-specific (`dispatcher.ts:479-493`) | PARTIAL (generic) |
| No path charges without placing colonies or a defined fallback | source-verified | Booking-fee fallback covers no-delivery (`bees.ts:1376-1380`); but in-bloom accept crashes before settlement (BP-01) | PARTIAL |

## Full trace

- **Public tool/action + exact schema.** No `cancel_contract` action; `inspect_contracts` returns current contracts. Schema stage 5.
- **Registration/availability predicate.** Stage 1.
- **Handler.** All rejections return `{ state, code:'VALIDATION_ERROR', data:{reason} }` (`registry-apiary-contracts.ts:201-225,239-283,325`); no `ROLLBACK`-specific path because no partial mutation occurs before validation.
- **Engine mutation.** None on rejection.
- **Scheduler/Night caller.** Settlement flips `status:'settled'` at Night (`bees.ts:1387-1413`); `activePollinationContractColonyIds` then stops excluding the colonies.
- **Persisted state + invariants.** `assertApiaryContracts` rejects settlement data on `accepted` contracts (`invariants-livestock.ts:461-469`).
- **Observation/alert.** `settlementNote` explains booking-fee fallback (`bees.ts:1407-1412`) and is surfaced through `inspect_contracts`; no cancellation hint.
- **Ledger/NAV settlement.** Booking fee = 25% of `fee × colonyIds.length` (`apiary-booking-fee.ts:1`, `bees.ts:1378-1379`).
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-05 (Medium)** — no cancellation/release tool and all failure codes are generic `VALIDATION_ERROR`. See `findings-and-fixes.md`.
- **BP-01 (Critical)** — the worst failure mode is a crash, not a recoverable rejection (stage 4).
