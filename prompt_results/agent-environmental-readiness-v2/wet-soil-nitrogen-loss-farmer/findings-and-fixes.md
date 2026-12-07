# Findings and fixes — wet-soil nitrogen loss farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

## High

### F-1: Wet-spring retention is not derived from the season's rain
At fertiliser booking, `fallNitrogenOrderCheck` builds retention from `springPrecipMm`, supplied only by the caller and defaulting to 0 (`src/farmbench/tools/work-order-planning.ts:388-429`; passed at `src/farmbench/tools/registry-work-orders.ts:1631-1645`). The state-derived helpers `precipMmBeforeDay` / `wetSpringRetentionFromHistory` (`src/farmbench/engine/nutrient-timing.ts:65-100`) have no production caller. A wet spring is therefore free unless the agent volunteers the number.

**Fix:** at order creation, derive `springPrecipMm` from persisted field weather history (`wetSpringRetentionFromHistory(app, history, 90)`) and pass it as the fourth argument into the fertilize effect, overriding any caller value (caller input echoed in `ignoredArgs`). Persist the factor on the work order as today.

### F-2: `get_nitrogen_balance` reports a different flux than settlement
The read recomputes denitrification/leaching from the current pool (`src/farmbench/tools/registry/observability.ts:2639-2668`), hardcodes `anaerobicGateOpen: wfps > 0.6` (`:2669`) while the live onset is 0.5 (`src/farmbench/engine/soil.ts:453`), and uses `effectiveDrainageCoefficientMmPerDay` instead of actual drainage (`:2658-2665`).

**Fix:** import `DENITRIFICATION_ONSET_WFPS` for the gate instead of the literal, use the persisted drainage/runoff depth (or the field's `tileDrainageMm` when present) rather than the capacity, and label the numbers as estimates or read them from the process ledger.

## Medium

### F-3: The persona profit lens is a starting-pool proxy
`wet-soil-nitrogen-loss-farmer` is a `soilLens` patching nitrate 80/5 and ammonium 15 with arms `['retained', 'leached']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:796-802`), not an application-timing or rainfall counterfactual.

**Fix:** replace with a lens that holds initial pools constant and varies the loss drivers — e.g. a wet-spring application timing vs a dry one, or tile installed vs not, with `wetSpringRetention` threaded through settlement.

### F-4: The persisted N process ledger is never exposed
`soil.nitrogenProcessLedger` is written every update (`src/farmbench/engine/soil.ts:646-650`, `:1067-1110`) but referenced nowhere in `observe-views.ts`; `get_nitrogen_balance` shows only today's recomputed flux.

**Fix:** add `seasonMineralizedKgHa`, `seasonDenitrifiedKgHa`, `seasonLeachedKgHa` and `events` from the ledger to `get_nitrogen_balance`, so the agent can reconcile applied vs lost vs remaining.

## Low

### F-5: Leaching cap and drainage basis are uncalibrated
`nitrateLeachingKgHa` caps the loss at 15 % of leachable nitrate and uses a 50 mm drainage basis (`src/farmbench/engine/soil.ts:508-514`); quarter-day updates scale the basis to 12.5 mm (`:609`), so the 15 % cap binds at only 12.5 mm of drainage.

**Fix:** document the 0.15 fraction as a calibration constant and add a band test against measured nitrate loss; consider a per-day basis that does not shrink with the update interval.
