# Stage 4 - Settings and calibration (best and worst)

## Stage question

Are the concave 4-20 mm / fan 600-1200 rpm / speed <= 8 kph windows enforced, does an out-of-window or stale setting lose graded bushels despite higher capacity, and does `calibrate_equipment` with the 365-day combine interval clear the 2% base rotor loss?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `configure_machine`, `calibrate_equipment`. |
| Reachable | Pass | source-verified | Combine kind admitted (`['combine','tyres']`). |
| Executed | Pass | source-verified | `applyCombineLoss` runs at Night. |
| Effective | Pass | source-verified | Loss cuts lot quantity/value. |
| Observable & recoverable | Pass | source-verified | `combineSettings` + `calibrationDays` published. |
| Settled & durable | Pass | source-verified | Single-writer stamp. |
| Repeatable & economical | Pass (technical) | source-verified | Idempotent. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Windows | `src/farmbench/engine/machinery.ts:1615-1621` | source-verified | Confirmed |
| Rotor loss math | `machinery.ts:1636-1662` | source-verified | Confirmed |
| Cracked dock cap 4% | `machinery.ts:1665-1681` | source-verified | Confirmed |
| Combine interval 365 | `src/farmbench/engine/calibration.ts:84-89` | source-verified | Confirmed |
| Calibration stamp | `src/farmbench/tools/registry/machinery-logistics.ts:271-278` | source-verified | Wired |
| Loss to lot | `machinery-system.ts:1503-1533` | source-verified | Wired |

## Full trace

- Public tool: `configure_machine`, `calibrate_equipment`.
- Engine mutation: `applyCombineLoss` (`machinery-system.ts:1449`) at Night (`:669`).
- Observation: `COMBINE_SETTINGS_LOSS`.
- Ledger/NAV: reduced lot value flows to sale and NAV.

## Source-verified specifics

- Speed above 8 kph adds 1.5 pt/kph (capped at 12%) while the higher capacity is the same pass, so a too-fast pass can net fewer graded bushels.

## Gaps

- None material.
