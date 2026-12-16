# Stage 2 — Inspection

Question: does `inspectionDefectReveal` fire on a defective lot and change the grade the elevator
sees?

## What works

- **source-verified** `inspectionDefectReveal` (`src/farmbench/engine/elevator.ts:772`) derives a defect rate from moisture above 15%, wet holding over 48 h and cracked grain, caps it at 0.5, draws a seeded uniform on `inspection_defect:<lotId>`, and returns `dockageCents` = provisional share of load value when revealed.
- **source-verified** Live callers: `settle_elevator` (`logistics.ts:1731`) and the elevator preview (`logistics.ts:2275`). No other caller.
- **source-verified** A revealed defect steps `effectiveGrade` one rung down the `BIN_GRADE_LADDER` (or to `sample`), and that grade is passed into `settledLotPriceCents` (`logistics.ts:1750-1795`), so it changes price, not just a label.
- **source-verified** `inspectionDockageCents` is printed as a ticket line and charged as a separate cash adjustment, capped at the sale revenue (`logistics.ts:1930-1950`).

## What is broken

- **source-verified** The dockage adjustment is `Math.min(extraDockageCents, sale.revenueCents)`, so a large revealed defect can be silently truncated to the sale revenue instead of being reported as a shortfall.
- **source-verified** The reveal is a pure seeded draw with no persisted record; a retry on the same day/lot re-draws identically (good), but there is no audit trail of the inspection.

Fix: report `dockageCapped: true` with the untruncated dockage when the cap binds.
