# Stage 5 — Zero hours

Unavailability must collapse available hours to zero so any off-farm request conflicts.

## Intent (docs)

Prompt lens: "confirm that unavailability collapses available hours to zero so any off-farm request conflicts."

## Source-verified

- `tools/registry/finance.ts:2091-2094` sets `ownerHoursAvailable = ownerAvailable ? OWNER_ANCILLARY_HOURS_AVAILABLE (12) : 0`. So an owner judged unavailable by `ownerAvailableFromState` has a zero hour budget.
- The conflict check at `:2095-2106` runs when `input.ownerHours !== undefined || offFarmHours > 0 || !ownerAvailable`. With `ownerAvailable === false`, any request carrying `offFarmHours > 0` and default `ownerHours = units + offFarmHours > 0` conflicts (`ownerHourConflict(hours, 0) === true`) and returns `CAPACITY_EXCEEDED` with no posting.
- **Exception:** a custom-work call that supplies `ownerHours: 0` explicitly makes `ownerHourConflict(0, 0) === false`, so the check passes despite unavailability (F3). The work-evidence gate (`:2077-2090`) still requires a completed harvest work order bound to a machine, so this is not free cash, but the owner-hours bound is absent.

## Verdict

**Mostly functional.** Zero-hour collapse is real for wage-only work and for custom work using the default `ownerHours`; the explicit-zero input is a gap.
