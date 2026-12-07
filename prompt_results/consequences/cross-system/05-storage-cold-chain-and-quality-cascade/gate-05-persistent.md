# Gate 05 — Persistent

Grade, hold, residue, wet clock and shrink survive their documented boundaries.

- The clock rollover only increments `yearIndex` and resets `day` to 1; it clears no state
  (`clock.ts:122-130`). There is no year-boundary wipe of `InventoryLotState`.
- Wet clock is cleared only when drying/aeration actually reaches the catalog safe moisture:
  `clearWetClockIfDry` returns the lot unchanged when no profile safe limit exists
  (`drying.ts:119-140`), so an unprofiled lot keeps its clock.
- Hold: `lotHoldActive` reads `lotHoldUntilTick` against `clock.ticks` (`food-safety.ts:467`,
  `:556`).
- Residue: `residueTestResult` is persisted and validated by `assertFoodSafetyState`
  (`storage-state.ts:181-187`).
- Heat-damage stamp survives a safe re-dry as a residual dock (`drying.ts:536-570`).
- Slow-moving lot products may still be in a structure across the boundary because the lot
  record, not the year, owns them.

Verdict: **pass** (source-verified persistence design). 730-day continuation not re-probed.
