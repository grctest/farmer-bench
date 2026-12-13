# Stage 1 - Orientation

Question: does `buildObservation` expose stone load, rock-risk zones and machine condition before fieldwork?

## Evidence chain

- Stone load is seeded per field: `src/farmbench/engine/scenario.ts:713` calls `initialStoneLoadForTexture(...)` from `src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture` (`soil-grading.ts:243`), which maps texture risk plus one seeded draw to a bounded 0..3 load. Land purchases get the same treatment in `src/farmbench/tools/registry/land-auctions.ts:73-75`.
- `src/farmbench/engine/observe.ts#FieldObservation` carries `stoneLoad?: number` (`observe.ts:1040`).
- `src/farmbench/tools/registry/observability.ts:642` publishes `stoneLoad: field.stoneLoad ?? 0` in field status, plus a `stoneDockageNote` for hand-picked fruit (`observability.ts:642-650`).
- `src/farmbench/engine/observe-views.ts:2867-2878` publishes `stoneLoad`, the crop's `stoneCeiling` from `soil-grading.ts#stoneCeilingByCrop`, `stoneBruiseRiskPct`, and `stoneBruiseRiskAfterPickPct` (one pick class removed).
- Machine condition is exposed through the machinery status tool and observation; the rock-trap seam `RockTrapState` (`src/farmbench/engine/state/foundation-seams.ts:519`, mounted at `land-state.ts:82`) is validated by `invariants-foundation.ts:283` but is **not** projected into `buildObservation` or field status (no `rockTrap` match in `observe.ts`/`observe-views.ts`).

## What works

An agent can read, before fieldwork, the field's stone load, the crop-specific ceiling that justifies a stone-pick pass, and the projected bruise-risk percentage before and after one pick. That is enough to decide whether to pick.

## What is broken or missing

1. **Rock-trap state is invisible.** The trap is the only harvest-time mitigation named by `harvest.ts#rockIngestionOutcome`, yet neither the machine status nor the field observation reports `engaged`. An agent cannot see whether the combine is protected.
2. **The published risk is only the quality-side dock.** `stoneBruiseRiskPct` (`soil-grading.ts:383`) reports `stoneBruiseDockagePct * sensitivity`; the harvest also removes the same share from quantity (`crop-completion-harvest.ts:1315`). See finding M2.
3. **No rock-risk zone read.** `stoneLoad` is a field scalar; there is no per-zone stone surface even though the run is zoned by default (`run-config.ts#SPATIAL_DEFAULTS`). This is a scope note, not a blocker: the settlement dock reads the field scalar only.

## Agent impact

The agent can plan a pick pass, but cannot verify trap engagement and will under-estimate the total stone haircut by roughly the quantity-side dock.

## Fix

- Add `rockTrap: { engaged, lastDamageDay }` to the machinery status projection and to `FieldObservation` (or the harvest explain block), sourced from `machine.rockTrap`.
- Publish `stoneQuantityDockPct` beside `stoneBruiseRiskPct` in `observe-views.ts`, derived from the same `stoneBruiseDockagePct * stoneDockageSensitivityForCrop` product used at `crop-completion-harvest.ts:694-698`.
