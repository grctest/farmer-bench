# Findings and fixes — drought-heat-at-bloom farmer

Severity order: High → Medium → Low. All findings re-derived from current source; numeric claims are runtime-probed pure functions (Node v26 type-stripping), season claims are source-verified from the committed baseline.

## F34-01 — High — Anthesis heat-kill gate unreachable on the audit seed

**Evidence:** `agronomy.ts:1404-1415` requires `floweringHotDays >= HEAT_DOME_REQUIRED_HOT_DAYS` (5, `events.ts:158`); `events.ts#hotDayStreak:163-181,322-327` also needs 5 consecutive ≥35 °C days. Runtime probe, seed 1: max streak neutral 2 / drought 2 / heat 3. Yield-level loss *is* live (`floweringHeatYieldFactor` corn 37 °C ×3 → 0.775, `timing-curves.ts:656`, `agronomy.ts:1319`).
**Why it blocks:** "extreme heat at anthesis blasts pollination" never fires on seed 1.
**Fix:** lower `HEAT_DOME_REQUIRED_HOT_DAYS` to a reachable streak or arm the agronomy kill from the rolled `heat_dome` event (`events.ts:184, 322`).

## F34-02 — High — No profitable fixed-seed drought/heat hedge season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20` (seeds 1–3 all `profitable:false`); `mechanicScenarios:47+` has no apiary/climate scenario; `lifecycle-drivers-environmental.ts:13-19` has no drought/heat lens.
**Fix:** publish paired regime counterfactuals with NAV/profit deltas.

## F34-03 — Medium — Climate fallback disagrees with catalog regime order

**Evidence:** `weather.ts:856-860` fallback thresholds vs `regimes.json:10,25` (neutral 0.50 first). Seed-1 draw 0.0715 → `drought` fallback, `neutral` with catalog.
**Fix:** derive fallback cumulative probabilities from the catalog order, or fail closed without a catalog.

## F34-04 — Medium — Drought desiccation floors at 0.44, not near zero

**Evidence:** `apiary-quality.ts#droughtDesiccationFactor:102-105` `max(0.3, 1-0.7*severity)`; probe 0.8→0.44, 0.6→0.58.
**Fix:** lower the floor / raise regime severity and assert the intended minimum in a test.

## F34-05 — Medium — Advisory forage omits drought severity

**Evidence:** settlement passes `droughtSeverity` (`bees.ts:1517`), the advisory `manage_bees action:forage` path does not; same seam as `agronomy.ts:673` zeroing precip under drought.
**Fix:** one shared `forageIndexForState` helper for advisory, tick and settlement.

## F34-06 — Medium — `get_apiary_quality` omits drought/heat hive signals

**Evidence:** `tools/registry/foundation.ts#apiaryQuality:563-620` has no smoke taint, siting hazard, drought severity or varroa season; those exist only in `observe.ts#ApiaryObservation:948`.
**Fix:** add the four fields to the quality row.

## F34-07 — Low — Stale honey-grade read in food-safety observation

**Evidence:** `observe.ts:533-546` reads `moisturePct`/`floralPurityPct`, but state uses `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`).
**Fix:** use the stored field names.

## F34-08 — Low — Dead legacy heat curve and stale duplicate file

**Evidence:** `timing-curves.ts#floweringHeatFactor:269` has no production callers (live is `floweringHeatYieldFactor:656`); `agronomy.ts.new` is a stale copy.
**Fix:** remove both.

## Resolved since older audit folders

Regime application, drought→honey/contract path, calibrated heat yield curve, bloom-overlap settlement and registered heat alert are all live in current source.
