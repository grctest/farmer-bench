# Hour conflict

## Scope

Trace `ownerHourConflict`; a request beyond the published owner-hour allowance must be rejected without posting income.

## Source trace

- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict(offFarmHours, ownerHoursAvailable)` returns `offFarmHours > ownerHoursAvailable`; both arguments validated by `requireNonNegative` (finite, ≥ 0).
- Handler (`src/farmbench/tools/registry/finance.ts#record_ancillary_income`):
  - `const OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (module constant, matches `OWNER_OPERATOR_BANDS.maxHoursPerDay` from `catalog/data/labour/labour.json`).
  - `const ownerHours = numberArg(input, 'ownerHours', units + offFarmHours)`.
  - Guard: `(input['ownerHours'] !== undefined || offFarmHours > 0) && ownerHourConflict(ownerHours, ownerHoursAvailable)` → returns `{ code: 'CAPACITY_EXCEEDED', data: { ownerHours, ownerHoursAvailable: 12 } }` before any ledger entry, settlement marker, standing hit, or state mutation.
- Ordering: the conflict check runs after work-evidence validation and before `daysLate`/`completed`/settlement-marker handling, so a rejected call posts nothing.
- Other owner-hour consumers share the same conflict helper: `accept_custom_job`/`acceptCustomJob` (`src/farmbench/engine/custom-job-market.ts`) and `hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts`), the latter against `ownerHoursForState`'s shared day budget.

## Runtime probe (seed 1, day 1 morning)

| Call | Result |
|---|---|
| `ownerHourConflict(12, 12)` | `false` (12 is allowed) |
| `ownerHourConflict(13, 12)` | `true` |
| `record_ancillary_income { offFarmHours: 13, wageCentsPerHour: 2000 }` | `CAPACITY_EXCEEDED`, `{ ownerHours: 13, ownerHoursAvailable: 12 }`, cash delta 0 |

## Invariants and gaps

- Per-call invariant holds: an explicitly oversized `offFarmHours` (or `ownerHours`) request is rejected with zero cash movement.
- **Gap (F1):** the guard is conditional on `input.ownerHours !== undefined || offFarmHours > 0`. On the custom-work path with `offFarmHours = 0` and no `ownerHours`, the check is skipped, and the default `ownerHours` is `units` (job count) rather than derived hours. See [04-custom-work-parity.md](04-custom-work-parity.md) and [findings-and-fixes.md](findings-and-fixes.md).
- **Gap (F2):** the handler checks only the request against a private 12-hour constant and never consults `ownerHoursForState` or charges `wellbeing.workedHoursToday`, so it does not enforce the shared owner-day budget that `accept_custom_job` and `hostAgritourism` enforce.

## Evidence class

- `source-verified`: `ownerHourConflict`, handler guard and ordering, constant and catalog alignment.
- `runtime-probed`: boundary calls 12/13 and rejection envelope.

