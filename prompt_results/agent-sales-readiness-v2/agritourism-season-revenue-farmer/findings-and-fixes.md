# Findings and fixes - agritourism

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F66-1 - Agritourism owner hours bypass the shared owner-hour budget
- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (`:538-563`) checks only `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY`; `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` (`:83-90`) has no agritourism caller, and the scheduler's `ownerHoursForState` budget is not consulted.
- Effect: an agent can host events and still book full field work in the same day.
- Fix: charge the event's owner hours through the scheduler capacity authority and refuse with `CAPACITY_EXCEEDED` on conflict.

## Low

### F66-2 - Standing factor reads the first neighbour
- `hostAgritourism` (`:567-568`) uses `state.neighbours?.[0]?.standing ?? 100`, so the realized gross depends on array order rather than a community authority.
- Fix: use the community standing score or a mean, and publish it in the result.

### F66-3 - Labour posted to an income account
- `hostAgritourism` (`:591-603`) debits `custom_work` for labour; every other labour posting uses `labor`.
- Fix: debit `labor`.

## Passing checks (no finding)

- Season, per-offering and daily headcount/owner-hour caps refuse before mutation (`:507-566`).
- Non-crop policy requirement is state-decoded and active-checked above 20 heads (`programs.ts:1103-1127`; `non-crop-insurance.ts#decodeNonCropPolicy`).
- Gross is engine-derived and standing-scaled; no caller rate (`:567-571`).
- Revenue and labour post as separate balanced entries (`:578-603`).
- Standing is persisted on the neighbour (`:604-609`).
