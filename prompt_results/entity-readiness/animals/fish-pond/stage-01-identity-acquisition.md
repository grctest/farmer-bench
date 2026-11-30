# Stage 1 — Identity and acquisition (fish pond, rerun3)

Verified current: fish is a bounded enterprise in `animal-enterprises.ts` (not a species), priced at 400000¢/acre with 200¢ fingerlings, 100¢ feed, 20 ponds and 500/acre ceilings, enforced at build/stock. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bounded enterprise | `animal-enterprises.ts#buildFishPond/#stockFishPond` | source-verified | pass |
| Capital/fingerling/feed | `POND_CAPITAL_CENTS_PER_ACRE=400000`, `FINGERLING_COST_CENTS=200`, `FISH_FEED_CENTS_PER_FINGERLING=100` | source-verified | pass |
| Cap 20 / 500 per acre | `MAX_FISH_PONDS=20`, `MAX_FINGERLINGS_PER_ACRE=500` | source-verified | pass |
| Not a species | `catalog/schemas.ts#ANIMAL_IDS` (no fish); no livestock path acquires it | source-verified | pass |
| NAV asset | `scoring.ts#scoreFarmRun` includes pond capital | source-verified | pass |

## Full trace

- **Tool/action:** `build_fish_pond`, `stock_fish_pond` (`tools/registry/crop-animal-expansion.ts`).
- **Handler:** caps checked before posting; 21st pond/over-stock refused with a specific code.
- **Ledger/NAV:** capital posted once to equipment; pond in NAV.

## Findings / now-fixed

- No current finding. `POND_CAPITAL` naming drift is FP-03 (Low).

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and acquisition (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
