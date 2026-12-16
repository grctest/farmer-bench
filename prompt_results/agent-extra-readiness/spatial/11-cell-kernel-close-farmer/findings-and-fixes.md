# Findings and fixes — cell kernel close

Verdict **READY-WITH-GAPS**: the live close is the kernel, not the diagnostic, and reaches NAV;
the cadence divisor and the diagnostic's defaults are the gaps.

## F1 [Medium] Annual demand is spread over 1460 ticks but cells update on 3 ticks per day

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:1584-1609` (Night closes and continues, skipping `updateDirtyChunks`) vs `:1020-1034` (`demandN = totals.nitrogenKgHa / GRID_TICKS_PER_YEAR`) and `GRID_TICKS_PER_YEAR` (:113).
- **Why:** a 365-day season processes cells 1095 times, so only 75% of the modeled annual uptake/quality sampling is applied; the divisor claims 1460.
- **Fix:** divide by the actual processing cadence or process cells on the Night tick before closing.
- **Evidence:** source-verified.

## F2 [Medium] `qDayForCell` is diagnostic-only with equal-weight defaults

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` (:1169-1195) defaults to 1/6 per channel; callers are only `tests/unit/engine/p1-spatial-realism.test.ts` and `spatial-nutrients-spray-health.test.ts`. Settlement uses `spatial/kernels.ts#closeDayCell` with `DEFAULT_SENSITIVITIES` at `grid-tick.ts:1372-1375`.
- **Why:** a published helper with no live caller that disagrees with the live blend by default.
- **Fix:** default it to `DEFAULT_SENSITIVITIES` and delegate to `closeDayCell`, or delete it.
- **Evidence:** source-verified.

## F3 [Low] Dirty-without-work cells would close to zero

- **Where:** `kernels.ts#qualityChannelMean` (:234-248) with `plainW = max(1e-9, weight)` at `grid-tick.ts:1366-1379`.
- **Why:** a chunk marked dirty with no accumulated weight closes every channel to 0; the Night zone-delta path avoids this by `markDirty: false`, but the invariant is implicit.
- **Fix:** return 1 when the plain weight is ~0 and document why.
- **Evidence:** source-verified.

## F4 [Low] Per-cell channels are unobservable

- **Where:** grid status shows moisture and zone means only (`tools/registry/grid.ts:60-115`).
- **Fix:** publish per-zone channel means from the receipt.
- **Evidence:** source-verified.

## F5 [Low] `lastGridTickStats` is process-global

- **Where:** `grid-tick.ts#lastGridTickStats`, read by `tools/registry/grid.ts`.
- **Why:** a multi-session process can surface another run's stats.
- **Fix:** scope by session/world.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `closeNightChunks` writes `qDay` from `closeDayCell`, zeroes every accumulator/weight, clears dirty bits and stamps `lastNightClosed` (`grid-tick.ts:1268-1450,1600-1610`).
- **source-verified** `DEFAULT_SENSITIVITIES` sums to 1 and `closeDayCell` is a geometric product (`kernels.ts:259-298`).
- **source-verified** the zero-GDD thermal fallback returns the unweighted mean and is receipted (`kernels.ts:214-253`; `grid-tick.ts:1390-1396`).
- **source-verified** settlement reads the closed raster through `qDayRollup`/`zoneCropValues`, not the diagnostic (`grid-tick.ts:1421`; `realism/zone-nav.ts:34-50`).
