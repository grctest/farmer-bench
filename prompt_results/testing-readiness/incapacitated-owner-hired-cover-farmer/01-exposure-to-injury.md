# 01 — Exposure to injury

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/community-welfare.md#Owner work capacity`: "Hazardous instructions are recorded as exposure, and a rolled injury now has a cause, severity, and deterministic recovery."

## Observed implementation

- `src/farmbench/engine/owner-exposure.ts:53-76` — `appendOwnerExposure` appends one bounded daily event, de-duplicates by id (`:64`), stamps year/day (`:68-69`) and slices to `MAX_OWNER_EXPOSURE_EVENTS_PER_DAY` (`:71`).
- `src/farmbench/engine/owner-exposure.ts:95-107` — unguarded relative risk by kind (confined_space 3, night_work 2, chemical 2.5, heat 2, heavy_machinery 1.8); guarded work retains 0.1 residual; combined multiplier capped at 4.
- `src/farmbench/engine/owner-exposure.ts:111-120` — `ownerExposureHazard` sorts events by id for determinism and returns `{multiplier, severityBoost, cause, kind}`.
- `src/farmbench/engine/owner-exposure.ts:79-84` — `consumeOwnerExposure` clears the seam after the Night roll.
- `src/farmbench/engine/wellbeing-system.ts:199+` — `ownerInjuryProbability` validates wellbeing and compounds night hours/overload/health; `slipRate` at `:165-175` is capped at 0.25.
- `src/farmbench/engine/wellbeing-system.ts:366-383` — `OWNER_RECOVERY_DAYS = {1:7, 2:21, 3:45}`, `OWNER_IMMOBILE_DAYS = {1:4, 2:14, 3:30}`, `ownerInjurySeverity(boost)` maps boost ≥2→3, ==1→2, else 1.

## Assessment

Exposure is bounded, deterministic and cleared on Night; severity/recovery tables are published constants. Source-verified only — no injury roll was executed.
