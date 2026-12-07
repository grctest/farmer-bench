# Stage 7 — Cancellation consistency

Cancel a booking from each enterprise; is the same penalty rate applied to both?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | cancel path + Night lapse |
| Registration/availability | `settleBookingForfeiture` (`coop-system.ts:578`) |
| Handler | `contractorBookingCancellationCents` → `cancellationPenaltyFromCostCents` |
| Engine mutation | forfeiture ledger entry, booking removed, standing -3 |
| Scheduler/Night caller | Night settlement / cancel handler |
| Persisted state/invariants | notice `NOTICE-CONTRACTOR-FORFEIT-<id>` |
| Observation/alert | `CONTRACTOR_BOOKING_FORFEITED` notice |
| Ledger/NAV | `contractor_expense` debit, `cash` credit |
| Source symbol | `src/farmbench/engine/coop-system.ts:557-629`; `contractor-capacity.ts:456-476` |
| Evidence class | source-verified |

## Trace

The forfeiture is `round(lockedCostCents * CONTRACTOR_CANCELLATION_PCT)` (`contractor-capacity.ts:456-467`, via `cancellationPenaltyFromCostCents` `:472-476`), applied by `settleBookingForfeiture` with no enterprise/field input (`coop-system.ts:578-629`). The `hire_contractor` handler rejects a caller-supplied `cancellationPct` that differs from 25% (`hire-contractor.ts:460-475`). The same rate therefore applies to a booking from any enterprise; only the locked cost (rate × acres) differs, which is expected. One low-severity caveat: the 25% literal is duplicated in two modules (`contractor-capacity.ts:102` and `coop-system.ts:558`), kept in sync only by comment (SRC-L1).
