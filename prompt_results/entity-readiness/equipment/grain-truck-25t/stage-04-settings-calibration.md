# Stage 4 - Settings and calibration (best and worst)

## Stage question

Does `calibrate_equipment` with the 365-day tyre interval reset the clock, does `configure_machine` record the trailer configuration rather than a caller label, and is an overloaded or misconfigured truck rejected at the gate with an actionable correction?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `calibrate_equipment`, `configure_machine` registered. |
| Reachable | Pass | source-verified | Truck kind admits `tyres` (`calibrationKindsForMachine`). |
| Executed | Pass | source-verified | Calibration stamps the ordinal; configure writes the seam. |
| Effective | Pass | source-verified | Tyre overdue raises fuel burn; configure publishes installed options. |
| Observable & recoverable | Pass | source-verified | `TYRES_UNCALIBRATED`; status `configure`/`installedOptions`. |
| Settled & durable | Pass | source-verified | Persisted stamps. |
| Repeatable & economical | Pass (technical) | source-verified | Idempotent by day. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Tyre interval 365 | `src/farmbench/engine/calibration.ts:84-89` | source-verified | Confirmed |
| Truck kinds `['tyres']` | `src/farmbench/tools/registry/machinery-logistics.ts:97` | source-verified | Wired |
| Calibration stamp | `machinery-logistics.ts:271-278` | source-verified | Wired |
| Tyre fuel uplift | `calibration.ts:364` (`tyreFuelUpliftPct`) | source-verified | Wired |
| Configure status | `src/farmbench/tools/registry/machinery.ts:784-785` | source-verified | Wired |
| Overload gate | `src/farmbench/engine/crop-haul.ts:409-415` | source-verified | Wired |

## Full trace

- Public tool: `calibrate_equipment {kind:'tyres'}`, `configure_machine`.
- Handler: applicability check, frozen/laid-up gates, worker hours, stamp.
- Engine mutation: `calibrationDays['tyres']`; `configure` seam.
- Observation: notice + status.
- Ledger/NAV: worker pay through labour; no separate cash line.

## Source-verified specifics

- A misconfigured trailer is refused by the haul gate before any grain moves.

## Gaps

- None material.
