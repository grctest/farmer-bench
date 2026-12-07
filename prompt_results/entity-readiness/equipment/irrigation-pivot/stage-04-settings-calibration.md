# Stage 4 - Settings and calibration

## Stage question

Is the best case a correct application rate matched to ET deficit and field capacity with calibration inside its interval, and the worst an over-application or stale calibration; does `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` reset the clock; does `configure_machine` record the field and rate rather than trusting a caller label; and is over-application visible as wasted water or cost?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Irrigation calibration kind, 180-day interval | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` | source-verified | Confirmed |
| Calibration tool supports irrigation | `src/farmbench/tools/registry/machinery-logistics.ts:113-118` (description lists irrigation) | source-verified | Confirmed |
| Stale calibration lowers pivot uniformity | `src/farmbench/engine/machinery-system.ts:1276-1305` (`IRRIGATION_UNCALIBRATED`) | source-verified | Confirmed |
| Configure records field and rate | `src/farmbench/tools/registry/machinery-configure.ts:107-140` | source-verified | Confirmed |
| Over-application capped at field capacity and waste recorded | `src/farmbench/engine/water-rights.ts:1764-1769` (`retainedMm`, `wastedWaterMm`) | source-verified | Confirmed |
| Capacity clamp disclosed | `water-rights.ts:1684-1707` (`IRRIGATION_CAPACITY_CLAMPED`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `calibrate_equipment`, `configure_machine`, `irrigate_field`.
2. **Schema** - `kind: irrigation`, `fieldId`, `applicationRateMmPerHour`.
3. **Handler** - calibration (`machinery-logistics.ts:113`), configure (`machinery-configure.ts`).
4. **Engine mutation** - calibration clock reset; `pivotUniformityPct` reduced when overdue; rate stored on the machine configure.
5. **Scheduler/Night** - overdue check at order completion.
6. **Observation** - `inspect_pivot` reports clogged nozzles and under-watered share.
7. **Ledger/NAV** - calibration consumes worker hours through the labour path.
8. **Invariants** - `pivotUniformityPct` 0-100 (`state/invariants-foundation.ts:131-132`).

## Source-verified specifics and gaps

- The "no-calibration-seam" prior finding is resolved: irrigation is a calibration kind at a 180-day interval and `calibrate_equipment(kind="irrigation")` is live.
- Configure records the field and rate; the pivot's uniformity is persisted, so a caller cannot declare perfect nozzles without a metered reading (`inspect_pivot`).
- Over-application is real: water above field capacity is counted as wasted and the permit/energy still charge the pumped mm.
