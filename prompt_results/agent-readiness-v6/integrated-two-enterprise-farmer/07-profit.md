# 19.7 Profit, invariants, repeatability
Header: seed `1` (label only, NOT run) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Aspect | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|
| Invariants every tick | `runTick` asserts after systems (tick.ts:116-118); facade asserts (:218,:278,:337); pollination accumulator bounds (invariants.ts:1100); forage caps (MAX_FORAGE_LOTS etc., crops.md lat) | `engine/state/invariants.ts#assertStateInvariants:118`, `engine/tick.ts#runTick:87` | source-verified | Settled/durable ✓ (source) |
| Combined NAV | `scoreFarmRun:1033` = terminal−opening, both bases; inventory/herds/apiary valued in `computeNav` (not fully re-read; symbol verified) | `engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#assessNavAcrossStates` (grep:53) | source-verified (symbol) / partial (buckets not enumerated) | ✓ mechanism |
| Repeat seam cycle | forage: one cut/field/crop-year guard (lat crops.md:115) allows next-year re-cut; graze rest interval `PADDOCK_REST_DAYS_REQUIRED` enforced (intercropping.ts:292); bee placement one-way (F19-05) limits repetition | source-verified | Repeatable ⚠ (bees) |
| Budget alert binding | `forageBudgetClosure:1523` compares **usable hay/silage inventory** vs `targetHeadDays × winter ration/head` (`winterStoredForageDemand:1486`, `dailyWinterStoredForageRationKgPerHead`); alert iff budget record exists & emergencyFeedKg>0 (`forageAlerts:1639-1648`) | `engine/forage.ts#forageAlerts` | source-verified | **F19-04: not bound to actual consumption** (non-winter feeding, ration incompleteness, feedReserve draw) and silent with no budget set |
| Economics | README committed-artifact: scripted driver seeds1–3 negative; CHANGELOG.md:17 notes only seed3 profitable in an earlier regeneration — conflicting dated artifacts, neither is this persona | README.md:3; CHANGELOG.md:17 | committed-artifact | **Economic: Not verifiable** |

Coexistence ≠ seam profit: both domains advancing in tick order is source-proved; that forage actually *fed* (ordinary hay lot consumed by feed path) and bees actually *changed value* (harvest factor) is also source-proved, but magnitude/repeatability over 365d is runtime-untested here. **Verdict: Partial (technical), Economic Not verifiable.**
