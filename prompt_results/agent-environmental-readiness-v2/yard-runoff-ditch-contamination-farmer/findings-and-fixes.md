# Findings and fixes — yard-runoff ditch contamination

Verdict **NOT-READY for this lens**: the helper math and the sediment debit are live, but the yard-routing chain is neutralised and its consequence is notice-only.

## F1 [High] Containment is hardcoded at the only Night caller

- **Where:** `src/farmbench/engine/automation.ts:362-363` in `advanceDrainageNight` (`containment?.yardRunoffTowardDitch ?? false`, `contained: containment?.contained ?? true`); the scheduler's Night pass supplies no containment, and no tool writes one.
- **Why:** `yardRunoffRouting` can never return `routedToDitch: true` in a real run, so the whole contamination lens is inert; the prompt notes it.
- **Fix:** persist yard containment on farm state, thread it through `runNightAutomations`/`advanceDrainageNight`, and expose a `manage_water_ops` action to build/repair containment.
- **Evidence:** source-verified.

## F2 [High] Even a routed yard has no priced consequence

- **Where:** `src/farmbench/engine/automation.ts:430-440` (`YARD_RUNOFF_TO_DITCH` notice only).
- **Why:** no complaint, standing hit, fine or cleanup follows; the chain stops at a notice, so the persona's "single conveyance share raises contamination risk" never reaches the economy.
- **Fix:** on routing, record a `runoff` neighbour complaint against the water-body neighbour and post a containment/cleanup charge behind a once key, with an enabling tool.
- **Evidence:** source-verified.

## F3 [Medium] Routing booleans are caller-supplied, not state-derived
- **Where:** `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` inputs.
- **Fix:** derive containment from structures and ditch direction from yard geometry/slope.
- **Evidence:** source-verified.

## F4 [Medium] The routed share never joins the sediment/conveyance curve
- **Where:** `waterwaySedimentLossForField` vs. `yardRunoffRouting`.
- **Fix:** accumulate the routed nutrient mass into the ditch-load/contamination chain.
- **Evidence:** source-verified.

## F5 [Medium] No paired containment lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** after F1/F2, add `yard_contained`/`yard_uncontained` with a NAV metric.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## Verified working

- **source-verified** `yardRunoffRouting` computes a bounded risk from rain and nutrient load and refuses when contained.
- **source-verified** `waterwayConveyanceShare` reduces `waterwaySedimentLossKgHa`, and the result is consumed by the agronomy Night pass as a real soil debit.
- **source-verified** tile-condition decay, maintenance and trafficability gain are settled from persisted drainage state.
