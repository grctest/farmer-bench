# Stage 2 — Order creation

**Question:** does a coverage work order initialize a bounded cell grid?

**Verdict: yes for the grid state, but the bound is only checked at the first advance, not at
creation.**

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (:585–671) validates
  `acres > 0`, created tick, due day, operation/domain membership, and initialises, **only when
  zones are supplied**, `coverage: { cellM: input.cellM ?? 10, doneRuns: [], doneAcres: 0 }`
  (:630–638) plus `zoneProgress` initialised to zeros (:609–612).
- `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` (:62–166) bounds total
  zone acres to `field.acres` (`CAPACITY_EXCEEDED`, :148–157) and rejects unknown ids
  (`UNKNOWN_ZONE`); `#planForZoneRequest` (:240–265) accepts `cellM` only as `1|5|10`, defaulting
  to `10`.
- `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity` (:690–710) carries that
  `cellM` into the create call, and the create site (:1210–1286) attaches it only for zoned
  orders (`...(zoneRequest.zones === undefined ? {} : { cellM })`). Live caller chain:
  field-work tool → `acresForZoneCreate` / `resolveZoneRequest` → `planOperationCapacity` →
  `planForZoneRequest` → `createWorkOrder`.
- `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` (:43–76) is the single geometry
  authority, with `cols = max(1, ceil(widthM/cellM))`, `rows = ceil(heightM/cellM)`, so the cell
  count is deterministic from `(acres, cellM)` via the square synthesis.
- The default opening field `F-001` is `acres: 40, widthM: 200, lengthM: 809`
  (`src/farmbench/engine/scenario.ts:707–712`), so a zoned order at `cellM: 1` synthesises a
  ~402×402 square ≈ 161,874 cells and one at `cellM: 10` ≈ 1,619 cells.

## Gaps

- The cap is not applied at creation: `createWorkOrder` never calls `coverageGridForOrder`. An
  agent can create a large `cellM: 1` order and only discovers the degradation on the first
  advance (Stage 5). No `COVERAGE_SIMPLIFIED` advisory is returned at creation/activation.
- Because `cellM` is the *only* knob exposed, the agent's choice of raster resolution directly
  decides whether the cell cap fires — see F2 in `findings-and-fixes.md`.

## Fix

- At creation/activation, call `coverageGridForOrder(order)` (or a new non-null
  `coverageGridDecision` helper) and return a `COVERAGE_SIMPLIFIED` advisory with
  `{reason:'cell-cap', derivedCells}` before any hours are charged. This also gives the agent
  the resolution/cap relationship up front.

**Evidence:** source-verified (`createWorkOrder`, `resolveZoneRequest`, `planForZoneRequest`,
scenario opening field, `gridGeometryFor`).
