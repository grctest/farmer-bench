# Stage 2 — Inspection

**Status: works; a seeded defect changes grade and cash.**

`inspectionDefectReveal` (`src/farmbench/engine/elevator.ts:743-801`) draws with `uniform(seed,'events',day,'inspection_defect:'+lotId,0)` at `:785-791`. The defect rate rises with moisture above 15%, wet holding past 48 hours and cracked grain (`:775-784`), capped at 0.5; the dockage is 2% of load value (`INSPECTION_DEFECT_DOCKAGE_SHARE` at `:727`, applied at `:793-799`). A clean dry lot is near zero.

Its live caller is `settle_elevator`: `logistics.ts:1601-1610` passes the real lot id, paid bushels, engine price, moisture, wet-holding hours, cracked share, seed and day. When `reveal.revealed === true`, `effectiveGrade` is moved one step down `BIN_GRADE_LADDER` (`:1613-1623`) — the downgrade is consumed by `settledLotPriceCents` at `:1627-1660`, so the price actually paid falls. The dockage enters `extraDockageCents` (`:1754-1755`) and is deducted from `sale.revenueCents` through a `cash` credit / `marketing` debit ledger post (`:1776-1799`). An `INSPECTION_DEFECT` notice is emitted at `:1892-1906`.

The `inspect` argument is caller-supplied but explicitly ignored: `forceMajeure`-style booleans are not consulted, and `inspect` appears only in `ignoredArgs` (`:1955`). A read-only quote tool `quote_elevator_inspection` (`logistics.ts:2076-2144`) exposes the expected dockage before settlement.

**No finding.** Both the grade downgrade and the dockage are real cash effects. Live-caller chain: `settle_elevator` (`:1601`) → `inspectionDefectReveal` (`elevator.ts:743`) → `settledLotPriceCents` (`:1627`) and ledger dockage (`:1781`). Source-verified, not runtime-probed.
