# Scheduler (coverage and RLE fallback)

Checks rejection of unsorted/overlapping coverage runs and a logged legacy fallback when RLE caps are exceeded.

## Documented intent
- `lat.md/scheduler.md#Work orders`, `lat.md/error-model.md`: coverage invariants must hold; RLE mask cap overflow logs a fallback warning.

## Current source
- `assertCoverageInvariants` (`engine/scheduler/work-orders.ts`) rejects invalid non-empty rectangles; it is now invoked by the hub. `[source-verified]` (`state/invariants.ts:153–163`).
- `noteMaskFallback` (`:776–781`) calls only an optional `onNote`; it does not call `core/fallback-warnings.ts#recordFallbackWarning`. Production callers (`engine/scheduler/index.ts:387`, `tools/registry/scheduler.ts:553–560`) omit `onNote`. `[source-verified]`.

## Findings
- **IP-1 fixed:** hub now calls `assertCoverageInvariants` for orders with a coverage seam. `[source-verified]`
- **IP-2 still open (High):** mask-cap fallbacks are silent in production. `[source-verified]`

## Verdict
Coverage validity: **pass (now fixed)**. Fallback telemetry: **gap**.
