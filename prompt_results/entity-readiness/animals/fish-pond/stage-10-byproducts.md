# Stage 10 — Byproducts and pond aftermath (fish pond, rerun3)

Verified current: harvest retains a bounded `residueLb` seam; pond capital persists once; mass balance holds; invariants catch negative stocks/duplicate pond ids. Verdict: mostly functional (FP-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Residue seam | `animal-enterprises.ts` bounded `residueLb` | source-verified | pass (FP-03 note) |
| Pond capital once | `buildFishPond` posts capital once; harvest keeps pond | source-verified | pass |
| Mass balance | fingerlings+feed in; fish+mortality+residue out | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified | pass |

## Full trace

- **Tool/action:** harvest, optional residue/manure application.
- **Handler:** residue retained with setback/once-only credit rules or explicit exclusion.
- **Ledger:** no double credit; no negative stock.

## Findings / now-fixed

- FP-03 (Low): residue is a bounded seam, not a full land-application nutrient credit; document the exclusion or add the credit.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and pond aftermath (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
