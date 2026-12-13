# Stage 6 - State validity

Prompt stage 6: confirm the post-pivot state still passes invariant checks with
no partial fields.

## What works

- Every state-changing tool result is invariant-checked at the dispatcher
  boundary: `assertStateInvariants(nextState)` in
  `src/farmbench/runner/dispatcher.ts:1530-1549` (it runs for read-only tools
  only when state changed, `1533`), and a violation is returned as
  `VALIDATION_ERROR`/`INVARIANT_VIOLATION` rather than committed.
- The night close re-validates the run: `facade.endPhase` calls
  `assertStateInvariants` and `assertDomainCapabilities` when the tick
  validates (`src/farmbench/engine/facade.ts:333-339`), and the run lifecycle
  calls the capability assertion at `220` and `280`.
- The pivot writes are shape-checked by existing invariants:
  - apiary colonies by `src/farmbench/engine/state/invariants-livestock.ts:377-430`
    (health 0-100, mite level 0-1, honey >= 0, placement enum, queen-status
    pairing). The establish handler writes catalog-derived values and
    `queenStatus: 'queenright'` with no `requeenUntilTick`
    (`registry-livestock-bees.ts:305-345`), which satisfies the paired check.
  - herd state by the livestock invariants (`invariants-livestock.ts`), and
    machines/land by their seams.
- `lat.md/state-seams.md:35-45` describes field seams as bounded and
  JSON-safe; a pivot only writes through the documented seams.

## What is broken or missing

1. **MP-04 - `buy_land` creates a partial field for the single realism mode.**
   The new field (`tools/registry/leases.ts:986-1012`) has no `zones`, no
   `gridRef`, no `microclimate` and no `parcelFeatures`, while opening fields
   in the same run carry zones, grid ref, per-zone soils and a microclimate
   (`scenario.ts:701-740`). `assertRealismContracts`
   (`state/invariants-advanced-systems.ts:231-330`) tolerates absent zones and
   grid, so the state *passes* the invariant gate - but the module's own
   comment says "zones, gridRef and cohorts are always materialized in the
   single mode" (`231-234`), and `lat.md/architecture.md:29-33` says the mode is
   always on. The field is therefore valid-but-partial: zone tools, per-zone
   truth and the grid tick do not apply to it until the agent defines zones.
2. **Capability validation is not re-run at the tool boundary.** The
   dispatcher checks `assertStateInvariants` only (`dispatcher.ts:1540`), not
   `assertDomainCapabilities`; a pivot that made a domain enabled-but-absent
   would pass the tool call and fail only at the next validating tick
   (`facade.ts:338`, night close).
3. **No post-pivot "no partial fields" report exists.** Nothing publishes which
   fields lack zones/gridRef in a zone-enabled run, so the agent cannot see the
   partial field without reading `get_management_zones` per field.

## Fix

- Attach zones/grid/microclimate/parcelFeatures to fields created by
  `buy_land` (reuse the opening-field pipeline), or record an explicit
  `zonesPending` stamp that the observation surfaces.
- Run `assertDomainCapabilities` alongside `assertStateInvariants` after
  tool mutations in the dispatcher.
- Add a post-pivot validity check to the fixed-seed probe script: assert every
  field in a zone-enabled run has `zones` and `gridRef`.
