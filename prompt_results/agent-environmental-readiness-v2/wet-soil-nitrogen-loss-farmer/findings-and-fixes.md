# Findings and fixes — wet-soil nitrogen loss farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

## High

### F-1: Wet-spring retention is not derived from the season's rain
At fertiliser booking, `fallNitrogenOrderCheck` builds retention from `springPrecipMm`, supplied only by the caller and defaulting to 0 (`src/farmbench/tools/work-order-planning.ts:388-429`; passed at `src/farmbench/tools/registry-work-orders.ts:1631-1645`). The state-derived helpers `precipMmBeforeDay` / `wetSpringRetentionFromHistory` (`src/farmbench/engine/nutrient-timing.ts:65-100`) have no production caller. A wet spring is therefore free unless the agent volunteers the number.

**Fix:** at order creation, derive `springPrecipMm` from persisted field weather history (`wetSpringRetentionFromHistory(app, history, 90)`) and pass it as the fourth argument into the fertilize effect, overriding any caller value (caller input echoed in `ignoredArgs`). Persist the factor on the work order as today.

Re-verified: `fallNitrogenOrderCheck` still defaults `springPrecipMm` to 0 (`work-order-planning.ts:422`) and the registry still forwards only the caller's value (`registry-work-orders.ts:1642-1644`); `wetSpringRetentionFromHistory`/`precipMmBeforeDay` have no live caller (`nutrient-timing.ts:65-100`; the only caller of `precipMmBeforeDay` is the equally uncalled `ureaIncorporationEfficacyFromHistory` at `:106-126`) (source-verified). The persisted `nitrogenRetentionFactor` IS consumed at completion now (`crop-operations.ts:516-529`), so the defect is the caller-only source of the factor, not a dropped factor.

**Improved fix:** there is no persisted daily precipitation history in state - a field carries only `seasonPrecipMm` and `rainMmLast24h` (`field-state.ts:269-271`), so `wetSpringRetentionFromHistory` cannot be fed as written. Two workable options: (a) reconstruct the 90-day history at booking from the deterministic seeded weather (`dailyWeather(context.seed, day)` for the prior 90 days - the weather is a pure function of seed and day), or (b) persist a rolling `DailyPrecipObservation[]` on the field in agronomy settlement and read it at booking. Either way, echo any caller `springPrecipMm` in `ignoredArgs` so the override is visible. Regression: a booking made after a 300 mm spring derives retention < 1 without any caller input, while a caller-supplied value is ignored and echoed.

### F-2 (High; scope corrected): `get_nitrogen_balance` reports a different flux than settlement
The read recomputes denitrification/leaching from the current pool (`src/farmbench/tools/registry/observability.ts:2639-2668`), hardcodes `anaerobicGateOpen: wfps > 0.6` (`:2669`) while the live onset is 0.5 (`src/farmbench/engine/soil.ts:453`), and uses `effectiveDrainageCoefficientMmPerDay` instead of actual drainage (`:2658-2665`).

**Fix:** import `DENITRIFICATION_ONSET_WFPS` for the gate instead of the literal, use the persisted drainage/runoff depth (or the field's `tileDrainageMm` when present) rather than the capacity, and label the numbers as estimates or read them from the process ledger.

Re-verified: the three divergences are still present (source-verified). Scope was incomplete: the read also calls `dailyDenitrificationLossKgHa` without `onsetWfps`/`fullWfps` (`observability.ts:2641-2645`), so it silently uses that function's defaults 0.6/1.0 (`soil.ts:917-918`) instead of the live 0.5/0.75 band (`soil.ts:453-454`, passed at `:598-604`). The displayed `anaerobicGateOpen` literal is therefore only one of three mismatches.

**Improved fix:** pass `onsetWfps: DENITRIFICATION_ONSET_WFPS` and `fullWfps: DENITRIFICATION_FULL_WFPS` into the read's `dailyDenitrificationLossKgHa` call, set `anaerobicGateOpen: wfps > DENITRIFICATION_ONSET_WFPS`, and replace the capacity-based drainage with the settled drainage depth (or read `seasonDenitrifiedKgHa`/`seasonLeachedKgHa` from `nitrogenProcessLedger` as F-4 proposes). Regression: at WFPS 0.55 with nitrate present the read reports a positive denitrification estimate and an open gate, matching the settlement band; at WFPS 0.45 it reports zero and a closed gate.

## Medium

### F-3: The persona profit lens is a starting-pool proxy
`wet-soil-nitrogen-loss-farmer` is a `soilLens` patching nitrate 80/5 and ammonium 15 with arms `['retained', 'leached']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:796-802`), not an application-timing or rainfall counterfactual.

**Fix:** replace with a lens that holds initial pools constant and varies the loss drivers — e.g. a wet-spring application timing vs a dry one, or tile installed vs not, with `wetSpringRetention` threaded through settlement.

Re-verified: the spec is still the same starting-pool counterfactual (`lifecycle-drivers-environmental.ts:796-802`, nitrate 80 vs 5, ammonium 15 both arms, arms `retained`/`leached`) (source-verified).

### F-4: The persisted N process ledger is never exposed
`soil.nitrogenProcessLedger` is written every update (`src/farmbench/engine/soil.ts:646-650`, `:1067-1110`) but referenced nowhere in `observe-views.ts`; `get_nitrogen_balance` shows only today's recomputed flux.

**Fix:** add `seasonMineralizedKgHa`, `seasonDenitrifiedKgHa`, `seasonLeachedKgHa` and `events` from the ledger to `get_nitrogen_balance`, so the agent can reconcile applied vs lost vs remaining.

Re-verified: `nitrogenProcessLedger` still appears only in `soil.ts` (type at `:23`, write at `:646-650`, accumulation at `:1067-1112`) and nowhere in `observe-views.ts` or the observability tools (source-verified).

## Low

### F-5 (Low; cap threshold corrected): Leaching cap and drainage basis are uncalibrated
`nitrateLeachingKgHa` caps the loss at 15 % of leachable nitrate and uses a 50 mm drainage basis (`src/farmbench/engine/soil.ts:508-514`); quarter-day updates scale the basis to 12.5 mm (`:609`), so the 15 % cap binds at only 12.5 mm of drainage.

**Fix:** document the 0.15 fraction as a calibration constant and add a band test against measured nitrate loss; consider a per-day basis that does not shrink with the update interval.

Re-verified: basis 50 mm default (`soil.ts:508`) and `50 * Math.max(0.25, hoursScale)` at `:609` are unchanged (source-verified). Correction to the number: the cap binds when `drainageMm / basis >= 0.15`, i.e. at **1.875 mm** of drainage on a quarter-day update (7.5 mm on a daily update), not at 12.5 mm. The finding stands - the shrink makes the cap bind 4x sooner per update than the daily basis - but the stated threshold was 6.7x too high.

## New findings (enhancement pass)

### NEW-01: Zoned fertilize commits ignore the order's nitrogen retention factor
The zoned path calls `applyFertilizerToZones` without `nitrogenEfficacy` (`src/farmbench/engine/crop-zone-commit.ts:699-708`), while the field path applies the persisted factor through `nitrogenRetentionForApplication` (`src/farmbench/engine/crop-operations.ts:516-529`). A fall-N order booked with `nitrogenRetentionFactor < 1` (wet-spring retention, split-N efficacy, urea incorporation efficacy) credits full nitrogen when committed per zone. Severity: Medium (partial mechanic - the loss penalty silently disappears on the zoned surface).

**Fix:** read `effectData.nitrogenRetentionFactor` (and the same split/incorporation factors) in the zone-commit fertilize branch and pass it as `nitrogenEfficacy` to `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523-559` already multiplies `base.nitrogenKgHa` by it). Regression (positive): a zoned fertilize order with retention 0.5 adds half the nitrate of the field path for the same rate and acreage. Regression (negative): retention 1 (or absent) is byte-identical to today, and a non-nitrogen product is unaffected.

### NEW-02: Urea incorporation efficacy hardcodes zero rain even though the history helper exists
At completion, an unincorporated urea pass is priced with `rainMmBeforeIncorporation: 0` (`src/farmbench/engine/crop-operations.ts:508-514`), so rain after application never reduces the incorporation penalty. `ureaIncorporationEfficacyFromHistory` (`src/farmbench/engine/nutrient-timing.ts:106-126`) was written for this and has no caller. Severity: Medium (partial mechanic; the penalty always applies at full strength).

**Fix:** feed real rain into the call - either a persisted rolling precipitation history (see F-1 improved fix) or the deterministic seeded weather for the days before incorporation - or delete the unused history helper if the always-penalize behaviour is intended and documented. Regression (positive): urea applied with `incorporationPlanned: false` on a day following 10 mm of rain retains more N than the same pass after no rain. Regression (negative): incorporated urea and non-urea products are unchanged.

### NEW-03: `get_nitrogen_balance` promises mineralization but never returns it
The tool description says it returns "mineralization and denitrification fluxes" (`src/farmbench/tools/registry/observability.ts:2632`), but the data object (`:2646-2673`) contains only denitrification and leaching estimates plus pool/WFPS fields. The agent is told it can see both sides of the N cycle and cannot. Severity: Low (observation/doc drift).

**Fix:** either add a `mineralizationKgHaToday` computed from `dailyNitrogenMineralizationKgHa` on the same soil inputs, or drop "mineralization" from the description. Regression (positive): the read returns a non-negative mineralization estimate on a warm, moist day. Regression (negative): on a cold or dry day both the estimate and denitrification are zero and the schema keys stay stable.

## Enhancement pass summary

- F-1: confirmed; fix improved (no persisted daily precip history exists; completion now consumes the persisted factor at `crop-operations.ts:516-529`).
- F-2: corrected (scope - the denitrification call also uses default onset/full 0.6/1.0 rather than 0.5/0.75).
- F-3: confirmed.
- F-4: confirmed.
- F-5: corrected (cap binds at 1.875 mm, not 12.5 mm).
- NEW-01: added (zoned fertilize bypasses retention).
- NEW-02: added (urea incorporation rain hardcoded to 0).
- NEW-03: added (mineralization promised but not returned).
- Fix collisions: NEW-01 and F-1 both touch nitrogen retention but in different paths (zone commit vs booking); they are complementary and neither regresses the other. F-2's improved fix overlaps F-4's ledger proposal - apply one authority (prefer reading the ledger) to avoid two sources.
- Runtime not re-probed; all evidence is source-verified.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-1 | High | OPEN | `fallNitrogenOrderCheck` still defaults `springPrecipMm` to 0 (`src/farmbench/tools/work-order-planning.ts:422`) and the registry forwards only the caller value (`src/farmbench/tools/registry-work-orders.ts:1642-1644`); `wetSpringRetentionFromHistory`/`precipMmBeforeDay` (`src/farmbench/engine/nutrient-timing.ts:65-100`) remain uncalled. |
| F-2 | High | OPEN | `get_nitrogen_balance` (`src/farmbench/tools/registry/observability.ts:2639-2674`) still omits `onsetWfps`/`fullWfps` (defaults 0.6/1.0 at `src/farmbench/engine/soil.ts:917-918` vs live 0.5/0.75 at `:453-454`), hardcodes `wfps > 0.6` (`observability.ts:2669`) and uses drainage capacity (`:2658-2665`). |
| F-3 | Medium | OPEN | The persona lens is still a starting-pool counterfactual (nitrate 80/5, ammonium 15; arms `retained`/`leached`) at `src/farmbench/runner/lifecycle-drivers-environmental.ts:796-802`. |
| F-4 | Medium | OPEN | `nitrogenProcessLedger` still appears only in `src/farmbench/engine/soil.ts` (`:23`, `:646-650`) and is never exposed by `observe-views.ts` or the observability tools. |
| F-5 | Low | DEFERRED no measured nitrate-loss band data to calibrate the 0.15 cap and 50 mm drainage basis (`src/farmbench/engine/soil.ts#nitrateLeachingKgHa`); the quarter-day basis shrink at `:609` is re-derived (cap binds at 1.875 mm per quarter-day update). |
| NEW-01 | Medium | OPEN | Zoned fertilize still calls `applyFertilizerToZones` without `nitrogenEfficacy` (`src/farmbench/engine/crop-zone-commit.ts:1234-1243`) while the field path applies the persisted retention (`src/farmbench/engine/crop-operations.ts:516-529`); the kernel would honour it (`src/farmbench/engine/spatial-nutrients-spray-health.ts:551-559`). |
| NEW-02 | Medium | OPEN | Unincorporated urea still passes `rainMmBeforeIncorporation: 0` (`src/farmbench/engine/crop-operations.ts:513`); `ureaIncorporationEfficacyFromHistory` (`src/farmbench/engine/nutrient-timing.ts:106`) remains uncalled. |
| NEW-03 | Low | OPEN | The `get_nitrogen_balance` description promises mineralization (`src/farmbench/tools/registry/observability.ts:2632`) but its data object (`:2646-2673`) returns none. |
<!-- closure-pass:end -->
