# Stage 2 — Best/worst assignment and working conditions

Scope: verify spray/haul/specialty and hour-cap gates are enforced, and calibration/cold-start risk is visible. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Spray gate | `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` (`scheduler/index.ts`), enforced `:372-377` | source-verified | both earned certs required |
| Haul gate | `HAUL_MIN_SKILL = 0.5` (`labour-ramp.ts:13`), `cdlGateForHaul` (`task-assignments.ts:302`), exemption `FARM_CDL_EXEMPT_MILES = 150` (`:202`) | source-verified | skill + CDL/exemption |
| Specialty gate | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:29`), `operatorQualifiedForOperation` | source-verified | enforced at binding |
| Hour cap | `withinOperatorDailyShiftCap` (`labor.ts:485-496`), `workerAvailable` `hours ≤ shiftHours×1.5` | source-verified | day-keyed |
| Calibration/cold start | `machinery-system.ts:320,810,1002,1259,1727`, `scheduler/machine-capability.ts:235` | source-verified | live gates, not in `scheduler/index.ts` (OPE-04) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | work-order/field-work/machinery tools |
| Registration / availability | respective registries; operator employed, qualified, within cap |
| Handler | dispatcher → scheduler gate → engine mutation; blocked bindings reject specifically |
| Engine mutation | crop/inventory/machinery state changes only for qualified binding |
| Scheduler/Night caller | `operatorQualifiedForOperation` at bind and progress |
| Persisted state / invariants | hour seam day-keyed; machine risk seam persisted |
| Observation / alert | rejection names enabling tool (certify/train/rest/repair/calibrate) |
| Ledger/NAV settlement | blocked work consumes no cash |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-04 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: certified operator with machine_operator 0.8 binds spray with a calibrated machine.
- Negative: uncertified spray / under-skill haul / out-of-exemption haul rejects specifically.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-04`. No runtime provider or full suite was run.
