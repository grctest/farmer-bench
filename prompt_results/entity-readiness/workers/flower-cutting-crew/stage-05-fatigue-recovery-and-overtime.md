# Fatigue, recovery and overtime — flower cutting crew

**Verdict: Partially functional — fatigue/recovery are live generically but a flower cut accumulates no per-cut fatigue (F-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Fatigue charge | `fatigueGainForHours` (`labor.ts`) | live per generic hours | source-verified |
| Night recovery | `NIGHT_FATIGUE_RECOVERY_POINTS` (`labor-system.ts`) | live at Night | source-verified |
| Overtime | published multiplier in `updateWorkerDay` | live | source-verified |
| Safety consequence | `safetyIncidentRate` (`safety-system.ts:7`) × `ppeHazardFactor` (`labor-system.ts:218-220`) | real, not cosmetic | source-verified |
| Four-window accumulation | no per-cut hours to accumulate (F-01) | cannot be demonstrated | source-verified |

## Trace

Generic fatigue and safety have real callers; but because no per-cut hours are booked, four bloom windows produce no durable cut-specific fatigue. F-01 governs this stage.

## How to fix

Once F-01 books per-cut hours, verify four-window fatigue accumulation and Night recovery through `dailyLaborCycle`/`fatigueGainForHours`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
