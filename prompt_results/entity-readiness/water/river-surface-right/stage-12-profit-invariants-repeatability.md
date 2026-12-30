# Stage 12 — Profit, invariants and repeatability

## Result

**Not runtime-verified.** A source-derived reconciliation is possible, and the guard paths all fail
safely, but the two High defects (RS-02, RS-03) and the expiry window (RS-04) must be fixed before a
365-day run can be called trustworthy.

## Fixed-seed season reconciliation (source-derived, not run)

Context: `seed = river-surface-audit-01`, `standard`, canonical opening, `river_surface_right`,
40 ac pivot field, one 365-day year.

| Line | Cents | Basis |
|---|---|---|
| Right purchase (1 yr, 80 ML, 420 LPM, 40 ac) | −282,000 | `buy_water_right` formula |
| Energy at full 80 ML | ≈ −1,219 | 1.3846 kWh/ML × 11 ¢/kWh |
| Winterisation | −6,000 | `WINTERISATION_COST_CENTS` |
| Burst repair if winterisation is skipped | −65,000 | `BURST_PIPE_REPAIR_COST_CENTS` (one per field-year) |
| NAV residual of the active right | +40,000 | `waterRightCapitalCents` (`acres × 1,000`) |
| Yield break-even at 460 ¢/bu corn | **613 bu ≈ 15.3 bu/ac** | `613 = 282,000 / 460` |

The yield gained depends on the drought draw and on `etWaterQualityFactor`; this audit cannot prove
it without a run. The break-even is an arithmetic floor, not a profitability claim.

## Guard-path check (all fail safely — source-verified)

| Guard | Result |
|---|---|
| No right, no pivot features | `NO_WATER_RIGHT` (`applyIrrigateCompletion` calls `ensureFieldWater` with `parcelFeatures: undefined`) |
| No right, pivot features | passes via the lazy implicit `well` right — **RS-02** (fails to guard) |
| Exceeded annual limit | `WATER_RIGHT_EXCEEDED`; settlement clamps to remaining and records an `irrigation_allocation` violation |
| Well capacity exceeded | `WELL_CAPACITY_EXCEEDED`, with `suggestedMm`, `remedies`, `enablingTool` |
| Saturated soil | `SOIL_SATURATED`; no ledger / no permit use |
| Below wilting point (no stand) | `BELOW_WILTING_POINT` |
| Active burst | `PIPE_BURST_ACTIVE` with `enablingTool: repair_burst_pipe` |
| Insufficient funds | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` |

## Second-season repeatability (source-verified mechanics)

- `usedMl` resets on the first `ensureFieldWater` of the new crop year (`normalizeWater`) — but only
  when `state.water.lastIrrigationYearIndex !== yearIndex`. **Caveat:** `recordWateringRound` in
  `water-operations.ts` also stamps `lastIrrigationYearIndex` (sibling finding DV-03); on a farm that
  uses labour `water_round` chores this can steal the reset stamp and pin the surface right at
  "remaining 0" into season two. This audit did not confirm the chore path is enabled for this entity
  but flags the shared risk.
- `expiresYearIndex` persists across the year boundary and the right is refused once
  `expiresYearIndex < yearIndex` (`WATER_RIGHT_EXPIRED` through the notice/probe path).
- `burstUntilDay` is an absolute day (`year*365 + day + 21`), so it persists across the boundary.
- Drought state is re-derived each tick from `state.events`; it is not persisted on the right, so a
  change of drought event re-evaluates the cutoff correctly on the next tick.

## Invariants that would catch a bad write

`assertWater` in `engine/state/invariants-sensing-marketing-water.ts` runs from the invariant sweep:
duplicate right ids, `usedMl > annualLimitMl`, zero-capacity wells, non-safe-integer irrigation-event
cents and day/year bounds are all rejected. A move to integer litres (RS-12) should be reconciled
against this check.

## Findings referenced

- RS-02 (High), RS-03 (High), RS-04 (High), RS-06 (Medium), RS-12 (Low).
