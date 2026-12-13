# Verification — farm security controls

## Fixed evidence setup

- Seed: **42**; ruleset **`realism_v1`** (the only ruleset); opening scenario **`standard`** diversified farm (`buildStartingState`); horizon **365 days** (`yearIndex 0`, days 1–365).
- Runtime: **not re-probed.** No `bun test`, no full check chain, no model provider, no dispatcher probe, no app run. No runtime success or failure is claimed.

## Evidence classes used

- **source-verified** — read from current `src/`.
- **committed-artifact** — checked-in tests referenced without executing them (`tests/unit/final-assets-infrastructure.test.ts`).
- **runtime-probed** / **historical** — none.

## What was verified (source-verified)

- `SECURITY_CONTROLS` has exactly four priced controls with coverage, power need and 365-day persistence; a caller-declared control is rejected; caps are 12 controls and 12 alarms and are invariant-checked.
- `installSecurityControl` validates site, power, duplicate (same site+control), cap and cash, appends one unique record and posts one balanced `repairs`/`cash` entry.
- `runSecurityPatrol` charges 1,200c and stamps a 7-day patrol clock; `raiseSecurityAlarm` creates a bounded seeded alarm; `investigateSecurityAlarm` charges 800c and marks it investigated, with specific refusals.
- `theftDeterrenceFactor` is the single control-to-loss authority: powered cameras, live controls, patrol (site-scoped), exposure factor, clamp `[0.05, 1]`; `theftNight` consumes it to price the reachable catalog theft event.
- The theft loss posts once per event/year, is capped at cash, and books the uncovered remainder as a payable; NAV reads both.
- The community Night pass turns open alarms into trespass complaints and investigated alarms into standing credits.

## Defects established

- **S-H1**: patrol multiplier unreachable at settlement (no site id passed).
- **S-H2**: alarm standing effect repeats every 7 days from a retained record.
- **S-M1**: expired controls are never pruned and block the cap.
- **S-L1**: persisted site ids are not invariant-validated.

See [findings-and-fixes.md](findings-and-fixes.md).

## Current-source corrections to the prompt's notes

- Duplicate control install at the same site **is** refused in current source (`DUPLICATE_CONTROL`, `farm-security.ts:210-213`); the prompt's "F-S1 not refused" note does not match today's code. Duplicates at *different* sites remain allowed and stack within the clamp.

## What could not be verified

- Any runtime dispatcher path, a theft occurrence on a given seed, a 365-day run or a second-year run.
- Entity profitability/margin.
- Whether committed tests currently pass (not executed).

## Queries / commands used

`rg` was unavailable; the repository grep tool and `grep` were used over `src/`, `tests/` and `lat.md/`. Patterns:

- `SECURITY_CONTROLS|installSecurityControl|theftDeterrenceFactor|theftExposureFactor`
- `runSecurityPatrol|raiseSecurityAlarm|investigateSecurityAlarm|securityAlarmNightSignals|applySecurityAlarm`
- `theftNight|lossBySeverity|camera|installedSecurityCameras|powerAvailable`
- `MAX_SECURITY_CONTROLS|MAX_SECURITY_ALARMS|assertSecurityState|persistenceDays`
- `SECURITY_ALARM_INVESTIGATION_STANDING_DELTA|SECURITY_ALARM_COMPLAINT_MAGNITUDE`

## Environment limitations

None: every workspace path was readable (no EIO).
