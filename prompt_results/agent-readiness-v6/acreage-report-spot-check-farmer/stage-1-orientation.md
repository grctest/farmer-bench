# Stage 1 — Orientation

Discover base acres, APH, planted history, filed acres, deadlines and stacking
state before filing.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `get_fsa_payment` (engine/fsa.ts#fsaPaymentReadout via observability), `get_field_status`, `get_observation`, `get_upcoming_obligations`. |
| Reachable | Read-only, phase `*`. |
| Executed | Handlers read `state.programs`, `programsState.applications`, `state.fields`. |
| Effective | `fsaPaymentReadout` computes election, eligibility, docs, base/planted/filed acres, spot-check preview (fsa.ts:71-148). |
| Observable/recoverable | `get_upcoming_obligations` publishes `dueDay: FSA_ACREAGE_REPORT_DEADLINE_DAY` and `FSA_PAYMENT_DAY` and the signup window (observe.ts:1355-1367). |
| Settled/durable | Read-only. |
| Repeatable/economical | Read-only. |

## Per-stage trace

- **Tool/schema:** `get_fsa_payment {crop, spotCheck?}`, `get_field_status`,
  `get_observation`, `get_upcoming_obligations`.
- **Handler:** `src/farmbench/engine/fsa.ts#fsaPaymentReadout`,
  `src/farmbench/engine/observe.ts#buildObservation`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** programs base acres/APH, applications.
- **Observation/alert:** deadline alerts in observe-alerts.ts:883-884.
- **Ledger/NAV:** readout only.
- **Source symbol:** `src/farmbench/engine/fsa.ts#fsaPaymentReadout`.
- **Evidence class:** source-verified.

## Notes

The readout is now spot-check aware (A-03 partially mitigated): it returns
`verification` from `acreageSpotCheck` and `code: FSA_SPOT_CHECK_CODE` when the
filed/planted variance fails (fsa.ts:115-151). The published deadline is still
the day-30 authority (see A-01).
