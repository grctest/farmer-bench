# Stage 3 - Storage (register, fill, drawdown, overflow)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_manure {register, status}` in `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`. |
| Reachable | pass | Requires cattle/swine/poultry herd or facility capacity; unique instance ids. |
| Executed | pass | `src/farmbench/engine/manure-storage.ts#registerManureFacility` records a bounded facility; `#dailyManureKg` derives daily production; `#advanceManureStorageNight` fills and clamps at capacity.
| Effective | pass | Application/haul draw the stored mass down; overflow is charged once per episode (`manureOverflowMarks`, resolved MF-04) rather than nightly. |
| Observable / recoverable | pass | Status publishes levels and capacity; overflow notices name the remedy. |
| Settled / durable | pass | Mass conservation is checked by `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` (within 1 kg).
| Repeatable / economical | pass | Daily cycle repeats across the year boundary. |

## Trace

- Tool: `manage_manure {action:'register'|'status'}`.
- Night caller: `advanceManureStorageNight` from the finance Night (`createFinanceSystem`, current order traced in stage 6).
- Engine: `registerManureFacility`, `dailyManureKg`, `advanceManureStorageNight`.
- Persisted state: facility levels, mass ledger.
- Observation/alert: `manureAlerts`.
- Ledger/NAV: overflow fines, facility value.
- Exact symbols as above.

## Notes

No defect found; mass conservation is an explicit invariant.
