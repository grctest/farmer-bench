# Stage 3 — Bin mixing

Design intent: `marketing-channels#Elevator and freight` expects commingling across a moisture spread to downgrade and dock the load.

**Status: works; mixing changes grade and cash. (source-verified)**

`binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:816-833`) steps the grade one rung down `BIN_GRADE_LADDER` for a spread >2 points and forces `sample` above 5. `binMixingDockageCents` (`elevator.ts:342-359`) charges up to 25% of load value for a spread >2.

Live settlement recomputes the spread from persisted provenance (`originStructureId ?? storageStructureId`) by comparing the settling lot with others in the same structure (`logistics.ts:1558-1585`); the rounded spread is applied at `:1612` and `:1671-1675`. The downgraded grade flows into `settledLotPriceCents` (`:1627-1660`); dockage joins `extraDockageCents` and posts to cash (`:1754-1799`). `moistureSpreadPts` and `binMixingDockageCents` are echoed at `:1968-1969`.

**No finding.** Segregated lots keep grade; commingled lots pay.

Live chain: `settle_elevator` (`:1558-1612,1671`) → `binGradeAfterMixing`/`binMixingDockageCents` (`elevator.ts:816,342`) → `sellSpotLot` plus dockage ledger (`logistics.ts:1764,1781`).
