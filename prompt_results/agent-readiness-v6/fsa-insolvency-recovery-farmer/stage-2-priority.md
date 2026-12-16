# Stage 2 - Priority

Verdict: **Fully functional**.

Goal: `liquidationPriority` orders secured, FSA and unsecured claims from state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `liquidationPriority` (`src/farmbench/engine/fsa.ts:212`) - cash, equipment, land, livestock, inventory as 1..5, unknown types 99 | source-verified |
| Consumer | `insolvencyRecovery` (`fsa.ts:257`) walks recoveries in that order | source-verified |
| Readout | `get_insolvency_status` publishes the forced-basis liquidation order together with recovery, discharge and remaining debt (`finance.ts:1770-1781`) | source-verified |
| Invariant | remaining debt never negative and no asset counted twice (per `lat.md/information-programs.md#Insolvency and support`) | source-verified (doc) |
| Classification | asset-class order is documented behaviour, not a defect (per the prompt notes) | historical |

## Gate Results

All applicable gates pass: the priority is a pure function of asset type with a closed known set and an explicit unknown bucket.

No findings at this stage.
