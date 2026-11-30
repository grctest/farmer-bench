# Stage 11 — Death, disposal and disease failure (fish pond, rerun3)

Verified current: 0.005 daily mortality reduces sellable stock, never becomes cash, and water-quality collapse/drought produce durable observable loss; rollback on harvest/sale after mortality. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mortality removes stock | `advanceAquacultureNight` decrements count | source-verified | pass |
| Disposal cost / no receivable | `animal-enterprises.ts` disposal + `assertStateInvariants` | source-verified | pass |
| Durable failure | water/drought stress persists in pond health | source-verified | pass |
| Rollback | harvest/sale after mortality fails before posting | source-verified | pass |

## Full trace

- **Tool/action:** `care_for_fish_pond`, harvest/sale attempts.
- **Handler:** dead fish removed from inventory; no receivable.
- **Night:** compounding mortality reaches grade/weight/sale.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
