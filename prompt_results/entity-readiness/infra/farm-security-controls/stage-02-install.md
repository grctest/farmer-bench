# Stage 2 — Install

**Result: Functional**, with one retention gap (S-M1).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Tool | `install_security_control`, `operations`, `M/A/E`, order 96.1 | `src/farmbench/tools/registry/farm-security.ts:18-62` | source-verified |
| Site validation | `isValidSecuritySite`: non-empty; `yard`, a structure id, a field id or a parcel id | `src/farmbench/engine/farm-security.ts:113-121` | source-verified |
| Power gate | a powered control (lighting, alarm) is refused `POWER_UNAVAILABLE` → `PRECONDITION_FAILED` naming `refuel_generator` | `src/farmbench/engine/farm-security.ts:207-209`; `tools/registry/farm-security.ts:41-58` | source-verified |
| Duplicate refusal | same `siteId` + `controlId` → `DUPLICATE_CONTROL` | `src/farmbench/engine/farm-security.ts:210-213` | source-verified |
| Cap | 12 controls → `RECORD_CAP_EXCEEDED` | `src/farmbench/engine/farm-security.ts:214-216` | source-verified |
| Cash | cost checked before paying; `INSUFFICIENT_FUNDS` | `src/farmbench/engine/farm-security.ts:217-219` | source-verified |
| One unique record | id `SEC-<site>-<control>` uniquified against existing controls; one record appended | `src/farmbench/engine/farm-security.ts:220-228` | source-verified |
| One posting | `paySecurity` debits `repairs`, credits `cash`, recomputes cash from the ledger | `src/farmbench/engine/farm-security.ts:174-193`, `:229-262` | source-verified |
| Retention | a control past `persistenceDays` stops deterring but is **never removed** from `security.controls` | `src/farmbench/engine/farm-security.ts:469-503` (skip), no prune pass | source-verified |

## Trace

`install_security_control` → site/control/power/duplicate/cap/cash guards → `installSecurityControl` → one `SecurityControlRecord` (`installedYearIndex`, `installedDay`, `conditionPct: 100`) → one balanced ledger pair. Rejections return the original state, so no cash moves on failure.

## Finding S-M1 (Medium) — expired controls permanently occupy the cap

`theftDeterrenceFactor` skips a control once `elapsed > persistenceDays` (`farm-security.ts:478-489`), but nothing removes it, and the install cap counts the retained array (`:214-216`). After 12 lifetime installs the farm can never install a fresh control, even though every old one contributes zero deterrence. Fix: prune expired controls in the Night pass or at install time (alarm/patrol history is separate and stays). Regression: after 365 days an expired control is removed and a new install succeeds; a live control is never pruned.
