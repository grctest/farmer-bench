# Stage 1 — Orientation

Question: does the agent see zone coverage and the current field multiplier before committing?

## Verdict

**Works with a gap.** The public tool surface exposes zone coverage, done-acres, and the
committed-zone bit, and the currently-persisted field scalars that the composition writes are
projected into `get_observation`. What is missing is a *pre-commit preview* of the expected
per-zone/post-commit multiplier, so the agent cannot verify composition before spending hours.

## What works (source-verified)

- Work-order truth is exposed on the observation surface.
  - `src/farmbench/engine/observe.ts#buildObservation` (`:4013–4018`) builds the context via
    `buildObservationContext`; `observe-views.ts:4820–4864` maps non-terminal work orders and
    spreads `workOrderCoverageSlice(order)` (`:2077–2082`, emits a bounded `coverageNote`) and
    `zoneWorkOrderSlice(order)` (`realism/zone-observation.ts:31–41`, emits `zoneId`,
    `zoneProgress`, `doneAcres`). The `WorkOrderObservation` type additionally names
    `committedZones`, `zoneProgress`, `doneAcres`, `coverageNote` (`observe.ts:1971, 1983–1988`).
  - Live caller chain for the committed-zone bit: `src/farmbench/tools/registry/scheduler.ts:1156`
    returns `workOrderCoverageView(prior)` (gated on `prior.zoneProgress !== undefined`,
    `:1152–1157`) from the verification tool. `work-orders.ts#workOrderCoverageView`
    (`:1395–1411`) publishes `zones`, `zoneProgress`, `doneAcres`, `doneRuns`,
    `committedZones` (`:1410`) and `mapNote`. So an agent that runs a field check can see exactly
    which zones are already committed before acting again.
  - `get_zone_detail` (`tools/registry/observability.ts:1221–1388`) publishes per-zone
    `acres`, `cropId`, `progress`, prescriptions and grid geometry — the zone facts needed to
    book a scoped order — and `get_field_status` (`:495–`) publishes field/zone soil state.
- The field scalars that the multiplier composition writes are observable in `get_observation`:
  `observe-views.ts#projectFieldBlocks` (`:3329`, called at `:4529` from
  `buildObservationContext`) publishes `residueKgHa` (`:3431–3433`), `stoneLoad`, soil N/P/K and
  pH. These are the same fields written by
  `scheduler/zone-commit.ts#applyProportionalFieldEffect` (`:114–205`).
- Input surface can express the scope: `tools/input-schema-fallbacks.ts` lists `zones`,
  `zoneIds`, `zone_ids`, `zoneAcres` (`:368`) and `zoneId` as a common key (`:1232`), so a native
  tool caller can name a zone before committing.

## Gap

- The agent sees the *current* field scalars and zone progress, but not the *expected*
  post-commit value per zone (the composed factor preview). It cannot verify that committing the
  remaining zones will reproduce the legacy whole-field multiplier without doing the arithmetic
  itself. This is an observability convenience, not a correctness blocker: the live composition
  is verified in stages 2 and 6.
- Minor: `committedZones` is published by the verify tool but not by `get_observation`'s work-order
  slice (`zoneWorkOrderSlice` returns only `zoneId`/`zoneProgress`/`doneAcres`). A text-only agent
  relying solely on `get_observation` must infer committed zones from `zoneProgress === 100`.

## Fix

- Add a read-only `previewZoneCommit(order, zoneId)` view in the observe/tool layer that reuses
  `zoneFactor` (and the headland normalization) to report field-scalar before/after values without
  writing state; expose it as an enabling tool on zoned work-order alerts. This also gives
  `zoneFactor` a live external consumer (finding F3).
- Add `committedZones` to `realism/zone-observation.ts#zoneWorkOrderSlice` (a pure read of
  `order.committedZones ?? []`) so `get_observation` matches the verify tool.

## Design-doc anchors

- `lat.md/tools.md#Observations` (lines 25–37): `buildObservation` projects fields, work orders,
  alerts and notices.
- `lat.md/tools.md#Tool contracts and perception` (lines 43–51): fallbacks + enabling tools keep
  the surface honest.
- `lat.md/scheduler.md#Coverage and zones` (lines 27–33).
