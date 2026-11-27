# Stage 3 — Bin mixing

**Status: works; mixing changes both grade and cash.**

`binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:816-833`) steps a grade one rung down `BIN_GRADE_LADDER` for a moisture spread above 2 percentage points and forces `sample` above 5 points. `binMixingDockageCents` (`elevator.ts:342-359`) charges up to 25% of load value for a spread above 2 points.

Live settlement resolves the spread from persisted provenance: `originStructureId ?? storageStructureId` at `logistics.ts:1558-1585` compares the settling lot with every other lot sharing that structure and takes the maximum absolute moisture difference (`:1574-1584`). The rounded spread is applied to `effectiveGrade` at `:1612` and to `binMixingDockageCents` at `:1671-1675`. The downgraded grade flows into `settledLotPriceCents` (`:1627-1660`); the dockage joins `extraDockageCents` (`:1754-1755`) and is posted as a real cash debit at `:1776-1799`. `moistureSpreadPts` and `binMixingDockageCents` are echoed in the result (`:1968-1969`).

**No finding.** Segregated lots keep their grade; commingled lots pay. Live-caller chain: `settle_elevator` (`:1558-1612,1671`) → `binGradeAfterMixing`/`binMixingDockageCents` (`elevator.ts:816,342`) → `sellSpotLot` plus dockage ledger (`logistics.ts:1764,1781`). Source-verified, not runtime-probed.
