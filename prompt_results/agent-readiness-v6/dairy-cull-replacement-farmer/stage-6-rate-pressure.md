# Stage 6 — Rate pressure

## Stage verdict

Partially functional. Replacement rate and target are computed from herd state and published in the depth read tool, but no production or settlement path consumes them; turnover pressure is advice, not a live decision driver (source-verified; runtime not re-probed).

## Scope

Trace replacement-rate/target calculations and determine whether they drive real decisions or only advice; balance turnover cost against lost production and empty-stall time.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Advice exposed through `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` action `genetics`/`replacement` (:681-718); no dedicated tool. | source-verified |
| Provider schema / fallback / aliases | `manage_livestock` generated fallback admits `maxPairs`, `cullRate`, `mortalityRate`, `growthRate`, `deductions`. | source-verified |
| Dispatcher validation | `validateToolArgs` over closed fallback. | source-verified |
| Handler | `manageLivestockDepth` calls `replacementTargetForHerd` and returns `replacementRate` in result data (:681,:718). | source-verified |
| Engine mutation | None from the read path; `src/farmbench/engine/livestock-genetics.ts#replacementRate` (:261) and `#replacementTargetForHerd` (:498-520) are pure. | source-verified |
| Scheduler / Night caller | No Night caller; `src/farmbench/engine/livestock-growth.ts:378-402` has its own `replacementRate` input for a separate projection helper. | source-verified |
| Persisted state / invariants | No replacement-pressure field written by the helper; `rebreedingPressure` on herd state comes from dairy operations, not this rate. | source-verified |
| Observation | Advice appears in tool result data only; `get_herd_status` has `rebreedingPressure` from lactation state. | source-verified |
| Ledger / NAV / scoring | No posting from the advice path; turnover economics only through actual buy/cull handlers. | source-verified |

## Positive path

An agent reads a computed replacement target and chooses to cull/buy in response; the decision itself posts cash through the stage 3/5 handlers.

## Negative / guard path

Ignoring the advice leaves state untouched and no invariant fails, confirming advisory status rather than an enforced mechanic.

## Citations

`src/farmbench/tools/livestock/registry-livestock-depth.ts:681-718`; `src/farmbench/engine/livestock-genetics.ts#replacementRate`, `#replacementTargetForHerd`; `src/farmbench/engine/livestock-growth.ts:378-402`.

## Stage findings

- **DC-04 — Medium:** replacement pressure has no live production/settlement caller; either wire the target into `buyLivestock`/cull decisions or label it explicitly advisory in tools and docs.
