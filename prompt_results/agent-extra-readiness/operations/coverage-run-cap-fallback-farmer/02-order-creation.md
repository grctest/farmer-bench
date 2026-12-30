# 02 — Order creation

**Question:** does a coverage work order initialize a bounded cell grid?

## What works

- `createWorkOrder` initialises coverage truth for a zoned order:
  `coverage: { cellM: input.cellM ?? 10, doneRuns: [], doneAcres: 0 }`
  (`src/farmbench/engine/scheduler/work-orders.ts:644-655`).
- `normaliseZoneInput` validates zone ids/acres and the sum against order acres
  (`src/farmbench/engine/scheduler/work-orders.ts:690-730`).
- `resolveZoneRequest` accepts persisted zone ids or inline zone objects and
  returns `UNKNOWN_ZONE` / `CAPACITY_EXCEEDED` on bad input
  (`src/farmbench/tools/registry-work-order-zones.ts:53-175`).
- The created order echoes its coverage truth through the tool response.
  `probe-02` books a till order on F-001 with `zones: [Z-01, Z-02]` and
  `cellM: 1`; the response is `code: OK` with
  `coverage: { cellM: 1, doneRuns: [], doneAcres: 0 }`.

## What is broken

1. **No grid is initialised at creation.** Only the empty coverage record is
   stored. `coverageGridForOrder` is called later inside `advanceWorkOrder`
   and synthesises a **square** grid from `order.acres`
   (`src/farmbench/engine/scheduler/work-orders.ts:1003-1014`), ignoring the
   real field `widthM`/`lengthM` because no live caller passes
   `coverageOptions.geometry` (`src/farmbench/engine/scheduler/index.ts:1135`).
   So the "bounded cell grid" is reconstructed per advance, not initialised
   and carried on the order.
2. **Whole-field orders get no coverage at all.** `createWorkOrder` only
   attaches `coverage` when `zones !== undefined`
   (`src/farmbench/engine/scheduler/work-orders.ts:644-655`), and the tool only
   forwards `cellM` when zones are present
   (`src/farmbench/tools/registry-work-orders.ts:1334`). An agent passing
   `cellM: 1` without `zones` silently gets a legacy order with no mask,
   `coverageNote` and no fallback telemetry.
3. **`cellM` is silently coerced.** `planForZoneRequest` maps any value other
   than 1/5/10 to 10 (`src/farmbench/tools/registry-work-order-zones.ts:262-265`),
   so `cellM: 3` is accepted and recorded as 10 — an agent cannot tell its
   request was changed.

## Verdict

**Partially works.** A zoned order initialises coverage *truth* and the cap is
enforced at advance time, but no bounded grid is initialised or stored, the
field geometry is dropped in favour of a synthetic square, and whole-field
orders are silently launched without coverage.

## Fix

1. Create the bounded `GridRef` once at order creation (from the real
   `field.widthM`/`field.lengthM`) and store it (or a geometry hint) on the
   order so every advance uses the same grid; reuse `coverageGridForOrder`
   instead of square synthesis.
2. For whole-field orders, either initialise a single implicit zone covering
   `field.acres` so `cellM` is honoured, or return a validation error when
   `cellM` is supplied without zone scoping.
3. Reject invalid `cellM` values in `planForZoneRequest` instead of defaulting
   to 10.

## Evidence

- `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts:644-655`,
  `:1003-1014`, `:1278-1285`;
  `src/farmbench/tools/registry-work-orders.ts:1311-1334`;
  `src/farmbench/tools/registry-work-order-zones.ts:262-265`;
  `src/farmbench/engine/scheduler/index.ts:1135-1144`.
- `runtime-probed`: `probes/probe-02-dispatcher-cap-order.seed1.out` (`booking`).

