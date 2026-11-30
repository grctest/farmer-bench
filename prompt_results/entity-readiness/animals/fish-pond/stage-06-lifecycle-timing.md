# Stage 6 — Lifecycle timing (fish pond, rerun3)

Verified current: `buildFishPond → stockFishPond → advanceAquacultureNight → createFishHarvestWorkOrder → harvestFishPond → sellFish → careForFishPond` are real reachable handlers; prerequisites cannot be skipped; early harvest yields lower grade. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chain steps | `animal-enterprises.ts` (`buildFishPond`, `stockFishPond`, `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish`, `careForFishPond`) | source-verified | pass |
| Work-order prerequisite | `createWorkOrder` starts `proposed`; activation required | source-verified | pass |
| Early harvest lower grade | `fishGrade`/harvest branch below `FISH_GROWTH_DAYS` | source-verified | pass |
| Bounds published | `fishPondStatus` reports season/growth days | source-verified | pass |

## Full trace

- **Tool/action:** each chain step exposed via `tools/registry/crop-animal-expansion.ts`.
- **Handler:** prereq checks (stocked, active work order, season) gate mutation.
- **Observation:** growthTargetDays/season bounds in pond status.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 6 — Lifecycle timing (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
