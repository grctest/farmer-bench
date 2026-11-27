# Stage 2 — Cull selection

The agent must identify a cullable animal and read back the attributes the price depends on. Class and lateness are now state-derived rather than caller-asserted — the v1 "silent prime default" gap is closed.

## What works

- `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1245`) returns a `CullClassAssessment` with `cullClass`, `monthsLate` and `reason` from herd state (age/breeding/lactation/condition). It is called by `cullQuoteForHerd` (`src/farmbench/tools/livestock/registry-livestock.ts:1221`) and the observation slice (`src/farmbench/engine/observe-views.ts:545`).
- `cullQuoteForHerd` (`:1213-1237`) combines `defaultCullPriceCentsPerHead` with `cullPriceCurve` to publish class, lateness, reason and price — a read-only quote kept separate from the mutation.
- In `sellLivestock`, a caller may only **discount** further: `callerDiscount >= stateDiscount` is rejected into `rejectedCullArgs`, and `callerMonthsLate < quoted.monthsLate` is rejected (`:1288-1310`). A caller cannot upgrade to `prime` to mint value. The result echoes `cullClassSource:'state'` (`:1562`). [[lat.md/livestock-systems#Genetics and breeding]]

## What is broken or missing for an AI agent

- `cullQuoteForHerd` has only one production caller (`sellLivestock` at `:1290`); no read tool exposes its price. The observation quote comes from a different formula (stage 1) and `cull_advice` still needs a caller-supplied base price.
- The `prime` class remains a silent full-price default when `cullClassForHerd` finds no reason to cull — correct, but the agent gets no "not cull-ready" advisory before calling the sale.
- `cullClassForHerd` operates at herd level, not per animal; individual cull eligibility is only checked after the sale starts via `animalIds`/deadstock guards (`registry-livestock.ts:1394-1440`).

## How to fix

- Expose `cullQuoteForHerd` through a read tool (or make `cull_advice` state-derived) and surface `cullReady:boolean` in the observation slice.

## Evidence

- `src/farmbench/engine/livestock-cohorts.ts:1245`; `src/farmbench/tools/livestock/registry-livestock.ts:1213-1237,1288-1310,1394-1440,1562`; `src/farmbench/engine/observe-views.ts:545`. [[lat.md/livestock-systems#Genetics and breeding]]
- Probe availability: `--seed 1` blocked by EIO; class derivation is source-verified.
