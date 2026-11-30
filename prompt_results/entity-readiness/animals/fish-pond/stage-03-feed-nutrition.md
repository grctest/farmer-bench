# Stage 3 — Feed and nutrition (fish pond, rerun3)

Verified current: 100¢/fingerling feed is charged once and drives the 120-day 1.5 lb growth; ration choice reaches weight at harvest; over/underfeeding degrades water/growth. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Feed cost | `FISH_FEED_CENTS_PER_FINGERLING=100` charged at stock | source-verified | pass |
| Growth target | `FISH_GROWTH_DAYS=120`, 1.5 lb/fingerling reference | source-verified | pass |
| Ration → weight/water | `careForFishPond(ration)`, `advanceAquacultureNight` growth/stress | source-verified | pass |
| Ledger reconciliation | `postLedgerEntry` once | source-verified | pass |

## Full trace

- **Tool/action:** `stock_fish_pond`, `care_for_fish_pond` with `ration:'plan'|'under'|'over'`.
- **Handler:** stock handler charges `FINGERLING + FEED` once; care stamps ration.
- **Night:** growthDays advances only with real ticks; ration affects health/growth.
- **Harvest:** weight reflects persisted growth, not caller label.

## Findings / now-fixed

- No current finding; FP-03's `FISH_FEED` symbol naming note is doc-level.

## Renewal (current source, 2026-11-30)

**Stage 3 — Feed and nutrition (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
