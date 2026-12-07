# Stage 4 - Settings, hygiene and calibration

## Stage question

Is cadence 2-3 milkings/day persisted; does the engine enforce it against mastitis risk; do `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`/`applyCalibrationConsequences` give the parlor a live calibration seam; and are withdrawal gates read from real treatment state?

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
| Milkings per day persisted on the herd | `src/farmbench/engine/state/herd-state.ts`; `registry-livestock.ts:1308` (`herd.milkingsPerDay ?? 2`) | source-verified | Confirmed |
| Mastitis rate .004 at 2x, .008 at 3x | `src/farmbench/engine/livestock-tick.ts:1055-1065` | source-verified | Confirmed |
| Bedding pressure multiplier | `livestock-tick.ts:1040-1046` | source-verified | Confirmed |
| Parlor calibration kind | `src/farmbench/engine/calibration.ts:47-93` (`milking_parlor`) | source-verified | Confirmed |
| Overdue calibration raises SCC and cuts components | `registry-livestock.ts:1700-1730` (`sccApplied + 120`, `*0.9`) | source-verified | Confirmed |
| Vacuum/liner state stamped at calibration | `src/farmbench/tools/registry/machinery-logistics.ts:277` (`vacuumKpa: 42, linerHours: 0`) | source-verified | Confirmed |
| Withdrawal from persisted treatments | `registry-livestock.ts:1570-1620` (`checkLivestockSaleAllowed`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `calibrate_equipment`, `manage_livestock action:collect`, `manage_livestock action:treat`.
2. **Schema** - `kind: milking_parlor`; herd/product.
3. **Handler** - calibration; collect.
4. **Engine mutation** - calibration days, vacuum/liner, SCC, components.
5. **Scheduler/Night** - mastitis roll, calibration consequences.
6. **Observation** - SCC, calibration notice, liner hours.
7. **Ledger/NAV** - calibration labour; milk value.
8. **Invariants** - SCC and component bounds.

## Source-verified specifics and gaps

- Cadence is persisted and drives both yield (3x gives a 1.15 frequency factor) and mastitis risk.
- The parlor calibration seam is real (`vacuumKpa`, `linerHours`, SCC uplift, component discount), and it is reset by `calibrate_equipment kind=milking_parlor`.
- Withdrawal is read from persisted treatments, not a caller label.
- **MP-L2**: `PARLOR_HOURS_PER_40_COWS = 2.5` is per milking (`machinery.ts:390-405`), so 40 cows at 2x is 5 h/day.
