# Stage 3: Hour conflict

Trace `ownerHourConflict`: a request beyond the published owner-hour allowance
must be rejected without posting income.

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `record_ancillary_income` optional `ownerHours` |
| Registration/availability | Live |
| Handler | `ownerHourConflict` (`ancillary-income.ts:87-94`), guard at `finance.ts:2540-2552` |
| Engine mutation | Rejects with `CAPACITY_EXCEEDED` before any posting |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | Reads a constant allowance, not persisted workload |
| Observation/alert | Rejection `data` carries `ownerHours` and `ownerHoursAvailable` |
| Ledger/NAV | None on rejection |
| Source symbol | `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`, `src/farmbench/tools/registry/finance.ts#record_ancillary_income` |
| Evidence class | source-verified |

## What works

- When the caller supplies `ownerHours` (or `offFarmHours > 0`), a value above
  12 is rejected with `CAPACITY_EXCEEDED` before the ledger is touched.
- The pure helper rejects negative/non-finite hours (`ancillary-income.ts:91-93`).

## What is broken or missing

- The guard is conditional:
  `(input['ownerHours'] !== undefined || offFarmHours > 0) && ownerHourConflict(...)`
  (`finance.ts:2542-2546`). A custom-work call with `units > 12`, no
  `ownerHours`, and no `offFarmHours` skips the check even though the default
  `ownerHours` is `units + offFarmHours` (F04-1).
- `ownerHoursAvailable` is the constant `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`
  (`finance.ts:157`, `:2540`); it does not subtract hours already worked today,
  so the job does not actually compete with farm chores (F04-2).
- Settling ancillary income never writes the hours back to owner workload
  (F04-2).

## Fix

See F04-1/F04-2.
