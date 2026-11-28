# Stage 2 — Inspection

Design intent: `compliance-trade#Documents and label constraints` and `marketing-channels#Elevator and freight` expect a revealed defect to downgrade the ticket.

**Status: works; seeded defect changes grade and cash. (source-verified)**

`inspectionDefectReveal` (`src/farmbench/engine/elevator.ts:743-801`) draws with `uniform(seed,'events',day,'inspection_defect:'+lotId,0)` at `:785-791`; the rate rises with moisture >15%, wet holding >48h and cracked grain (`:775-784`, capped 0.5), with dockage at `INSPECTION_DEFECT_DOCKAGE_SHARE` (`:793-799`).

Live caller: `settle_elevator` at `tools/registry/logistics.ts:1601-1610` passes the real lot id, paid bushels, engine price, moisture, wet-holding hours, cracked share, seed and day. When revealed, `effectiveGrade` steps down `BIN_GRADE_LADDER` (`:1613-1623`) and feeds `settledLotPriceCents` (`:1627-1660`), lowering the paid price; dockage joins `extraDockageCents` (`:1754-1755`) and is posted as a real `cash` credit / `marketing` debit (`:1776-1799`); an `INSPECTION_DEFECT` notice is emitted (`:1892-1906`). Caller `inspect` is ignored (`:1955`).

**No finding** for the live path. See F-05 in findings-and-fixes for the preview-vs-reveal disclosure nuance.

Live chain: `settle_elevator` (`:1601`) → `inspectionDefectReveal` (`elevator.ts:743`) → `settledLotPriceCents` (`:1627`) → dockage ledger (`:1781`).
