# Fatigue accumulation — overtime-and-fatigue farmer

## Verdict

**Guarded.** Fatigue is persisted, recovers nightly, and gates worker availability at the documented threshold.

## Design intent (lat.md)

`lat.md/machinery-labor.md#Labor` documents worker hours, fatigue gain and pay settlement; prompt §3.1 requires `[[src/farmbench/engine/labor.ts#fatigueGainForHours]]` and `NIGHT_FATIGUE_RECOVERY_POINTS` to gate availability.

## Current-source verification

- **source-verified** `labor.ts:104-109` — `fatigueGainForHours(hours)` uses a fixed 8-hour threshold (`5 × max(0, hours − 8)`); `:125` adds it to `worker.fatigue`; `:141` publishes `NIGHT_FATIGUE_RECOVERY_POINTS = 12`.
- **runtime-probed** `fatigueGainForHours(12)` → `20`; recovery points → `12`.
- **source-verified** `labor.ts:270-276` `workerAvailable` refuses a worker whose fatigue exceeds the availability cutoff (90), using `shiftHours × 1.5` as the per-assignment cap.
- **source-verified** `task-assignments.ts` stamps hours worked on assignment; Night settlement applies recovery.

## Observed state changes / rejection codes / score effects

- **source-verified + runtime-probed:** successive 12-hour days add 20 fatigue each; crossing the 90 cutoff makes the worker unavailable for the next assignment; a Night recovers 12 points.
- **Rejection codes:** assignment-time availability refusal (worker-level), not an engine error code.
- **Score effect:** an unavailable worker cannot complete work; lost production and pay flow to NAV through the normal settlement path.

## Gap

No functional gap. Documentation nuance: the 8-hour fatigue threshold is fixed while the assignment cap is `shiftHours × 1.5` — different bases, already described in the docs.

## Fix direction (prose only)

None required. Optional: make the distinction explicit in `lat.md/machinery-labor.md#Labor` so an auditor does not flag a false inconsistency.

**Evidence: source-verified + runtime-probed.**
