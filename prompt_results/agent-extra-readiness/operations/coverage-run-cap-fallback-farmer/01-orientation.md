# Stage 1 — Orientation

**Question:** does the agent see the coverage-encoding and cell-addressing contracts before
creating orders?

**Verdict: partial.** A fallback, once it happens, is observable through the order view and the
notice stream, but the cap constants and encoding contract are not available up front through
the curated public tool/API surface. The prior audit's claim that the constants are
agent-discoverable via public exports is **not** true in this checkout.

## What works (source-verified)

- `src/farmbench/engine/observe-views.ts#workOrderCoverageSlice` (:2077–2082) calls
  `workOrderCoverageNote(order)` (`work-orders.ts:1426–1452`) and attaches a bounded
  `coverageNote` with `mapState` (`full|simplified|unavailable|unknown`), `reason`
  (`run-cap|cell-cap|unsupported-resolution`) and `capValue`, built into every non-terminal
  `WorkOrderObservation` at `observe-views.ts#buildObservation` (:4820–4864). Live caller chain:
  `get_observation` → `buildObservation` → `workOrderCoverageSlice` → `workOrderCoverageNote`.
- `get_work_orders` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, :450–469)
  pages raw `state.workOrders`, so `coverage.maskDetail`, `coverage.doneRuns`, `cellM`,
  `zoneProgress` and `committedZones` are readable directly even after an order completes.
- The dashboard publishes the caps as `coverageCaps.{runCap,cellCap,maxCols}`
  (`src/_elysia/app/src/sessions/observation.ts:5205–5209`) and renders a reason chip per cap
  (`src/_astro/src/components/game/coverage-receipt.tsx#coverageMapState`, :91–130, :132–161).
- `lat.md/scheduler.md#Coverage and zones` and `#Coverage encoding and zone commits`, and
  `lat.md/spatial-internals.md#Cell addressing and hashing` / `#Coverage masks`, publish the
  intended contract (square synthesis, 1/5/10 m, caps, RLE runs, idempotent commits) to readers
  of the design docs, not to the in-run agent.

## Gaps

1. **F5 [Low] — cap constants are not on the public API/tool surface.** `WORK_ORDER_MASK_RUN_CAP`,
   `WORK_ORDER_MASK_CELL_CAP`, `WORK_ORDER_MASK_FALLBACK_NOTE` and `assertCoverageInvariants` are
   **absent** from `src/farmbench/public/engine.ts` and `src/farmbench/api-manifest.json` (only
   `advanceWorkOrder` is exported there); no `get_coverage_caps` tool is registered. A text-only
   agent must first trigger a fallback to learn a `capValue`. The only cap publication is the
   human-facing Elysia spatial view (:5205–5209).
2. The observation does not state the encoding contract (runs are `r0/r1/c0/c1`, exclusive ends,
   lexicographic order), the precedence of fallback causes, or that `cellM` drives the cell cap.
   An agent cannot predict *when* the mask will degrade before spending hours.

## Fix

- Export the four cap/note symbols through `src/farmbench/public/engine.ts` and regenerate
  `src/farmbench/api-manifest.json`, or add a read-only `get_coverage_contract` observe tool that
  publishes `{cellMs:[1,5,10], runCap, cellCap, maxCols, runEncoding, fallbackPrecedence}`.
- Add a static `coverageContract` block to `WorkOrderObservation` so the agent sees the unit of
  columns and the fallback order (`unsupported-resolution` → `cell-cap` → `run-cap`) before it
  creates an order.

**Evidence:** source-verified (public barrel + observe-views + registry/observe + dashboard view).
