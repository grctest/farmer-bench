# Stage 04 — Settings and calibration: best and worst

## Stage question

Can the agent calibrate the tractor's tyres inside the 365-day interval, does an overdue calibration change a persisted outcome, and does `configure_machine` record the chosen implement rather than trusting a caller label?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `calibrate_equipment` registered once; `tyres` is a published kind |
| Reachable | Pass | source-verified | Tractor is `kind: tractor` → applicable kind `tyres`; not laid up and not freezing |
| Executed | Pass | source-verified | Handler stamps `calibrationDays.tyres` and accrues worker hours |
| Effective | Pass | source-verified | Overdue tyres add a fuel-burn uplift and publish `TYRES_UNCALIBRATED` |
| Observable & recoverable | Pass | source-verified | `get_machinery_status.calibrationDays`; notice names the enabling tool |
| Settled & durable | Pass | source-verified | Ordinal stamp persisted across ticks and year boundary |
| Repeatable & economical | Pass | source-verified | 365-day interval re-arms; worker-hour cost is 0.5 h |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Calibration kinds and intervals | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`), `#CALIBRATION_INTERVAL_DAYS` (`:84-99`) | source-verified | `tyres: 365` |
| Tractor's applicable kinds | `src/farmbench/tools/registry/machinery-logistics.ts:92-105` | source-verified | `tractor: ['tyres']` |
| Handler resets the clock | `machinery-logistics.ts:271-303` | source-verified | `calibrationDays[kind] = dayOrdinal(...)`; returns next due |
| Lay-up / freeze refusals | `machinery-logistics.ts:165-204` | source-verified | `MACHINE_LAID_UP`, `FROZEN_GROUND`; non-destructive |
| Overdue predicate | `src/farmbench/engine/calibration.ts#calibrationOverdue` (`:304-333`) | source-verified | Missing stamp counts as never calibrated |
| Overdue tyres raise burn | `calibration.ts#tyreFuelUpliftPct` (`:364-371`); `machinery-system.ts#regimeFuelUplift` | source-verified | 8% uplift folded into `machineFuelBurnL` |
| Notice | `machinery-system.ts:1401-1411` | source-verified | `TYRES_UNCALIBRATED` |
| Configure records implement | `src/farmbench/tools/registry/machinery-configure.ts:514-560` | source-verified | Stored `attachmentId` from catalog, not caller text |
| Ballast / tyre pressure recorded | `machinery-configure.ts:382-415, 554-558` | source-verified | Bounds-checked and persisted in `configure` |

## Full trace

- Public tool: `calibrate_equipment` (`machinery-logistics.ts:113-307`), `configure_machine`.
- Schema / registration / availability: machinery domain, phase M/A/E; `kind` required and validated against `CALIBRATION_KINDS`.
- Handler: machine lookup, applicability, lay-up/freeze gates, optional worker hours, stamp.
- Engine mutation: `calibrationDays` on the machine; labour pay accrual for a hired hand.
- Scheduler / Night: `applyCalibrationConsequences` (`machinery-system.ts:1166-1412`) reads the stamp on active work and applies the tyre notice; `regimeFuelUplift` reads `tyreFuelUpliftPct` in the fuel draw.
- Observation: `get_machinery_status.calibrationDays`; `TYRES_UNCALIBRATED`.
- Ledger / NAV: no separate cash line for calibration; owner hours unpriced, hired-hand pay through labour.
- Invariants: calibration stamp is a persisted map; no invalid-state path.

## Source-verified specifics and gaps

- The prompt frames calibration as ballast, tyre pressure and a graded job. For this tractor only `tyres` is a calibration kind; ballast and tyre pressure are `configure_machine` settings, not calibration stamps.
- The overdue consequence is a fuel-burn uplift plus a notice, not a crop-quality penalty; that matches the tractor's role as a power unit.
- The cold multiplier drift noted in stage 03 does not affect calibration.
