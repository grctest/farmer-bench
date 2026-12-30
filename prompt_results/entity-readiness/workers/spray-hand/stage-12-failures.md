# Stage 12 — Failure modes

## Scope

Four named failures are real and consequential: label violation, uncalibrated over-application, drift complaint, missed REI. Each guard must fail safely (no quality minted, no chemical cost erased, standing not silently unchanged) and recovery through a public tool.

## Stage verdict

**Partially functional** — all four have live guard/settlement paths, but the changeover, calibration-machine and wind-geometry defects can let a bad application through.

## Failure matrix

| Failure | Guard path (fail-safe?) | Consequence | Recovery tool | Finding |
|---|---|---|---|---|
| Label violation | Legal-mirror reasons block at booking and activation (`LABEL_VIOLATION`); non-mirror reasons record a violation and priced warning; `strict` hard-blocks all. Last line: `applySprayLabelChecks` at completion, plus harvest PHI gate. | `recordViolation` persists per field; warnings echoed; strict blocks with no chemical consumed. | Correct label choice / `scout_field` / reschedule (`advance_one_day`); inspect with `get_spray_stop_status`. | SPRAY-02, SPRAY-05 |
| Uncalibrated over-application | Settlement `calibrationOverdue` multiplies applied rate by `sprayerAppliedRateErrorPct`; extra chemical billed from lots / accounts payable; `sprayDamage` and seedbank updated. | Extra `crop_protection` debit + payable; efficacy loss via `sprayEfficacyForField`. | `calibrate_equipment kind=sprayer` (stamps `calibrationDays`, charges worker hours). | SPRAY-09 |
| Drift complaint | Pre-booking `sprayDriftDecision` hold; seeded post-spray roll in `applySprayDriftComplaints`; same-day `spray_guard` halves odds. | Persistent complaint → standing dock → terms multiplier; `SPRAY_DRIFT_COMPLAINT` notice. | `get_drift_risk`, `choose a calmer day`, `assign_task spray_guard`; standing repair via community tools. | SPRAY-02 |
| Missed REI | `field.rei.untilTick`; `reiEntryBlocked` blocks activation with `SAFETY_BLOCK`; override requires `supervisorOverride` + `reiAcknowledgedBy`, which records a violation and `reiOverrideConsequence` (illness/WPS). | Field sealed to workers; override logs violation + illness; harvest/entry blocked. | `advance_one_day` / wait ticks; do not override; `get_spray_stop_status`. | SPRAY-07 |

## Trace summary

Each failure is consequential rather than a silent no-op: a label cut records a violation and can block; an uncalibrated sprayer over-applies and charges for the extra chemistry; a drift event produces a persisted complaint with standing and price effect; an REI entry is blocked or becomes a recorded illness/violation. Recovery paths all exist as public tools. The residual risk is that SPRAY-02 and SPRAY-08/09 can cause the wrong guard to fire or be skipped on some orders, and SPRAY-01 can mis-handle the buffer on fields without a persisted setback.

## Findings referenced

- SPRAY-01, SPRAY-02, SPRAY-05, SPRAY-08, SPRAY-09.
