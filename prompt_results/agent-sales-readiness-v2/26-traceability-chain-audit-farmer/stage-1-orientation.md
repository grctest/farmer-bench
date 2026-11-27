# Stage 1 — Orientation

The agent must see lot lineage, custody gaps and audit status before selling. Current `buildObservation` exposes a bounded `sales` slice with chain-audit counts and a saleable-lot view, but it does not show which lot lacks origin evidence or offer a lot-provenance read tool. Orientation is partially usable, not sufficient for the persona.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) now attaches `sales: salesView` (`:1249`), produced by `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:310-377`, called at `:1971`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- The chain subsection (`observe-views.ts:630-647`) reports `complete`, `missing`, `waived`, a bounded `outstanding` list of duty ids and `enablingTool:'get_chain_audit'` whenever any audit row exists. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- `saleableLots` (`observe-views.ts:320-376`) exposes `lotId`, `grade`, `moisturePct`, `mycotoxinRiskIndex`, `netQuoteCentsPerUnit` and `enablingTool:'sell_spot'`; `get_chain_audit` is registered at `src/farmbench/tools/registry/foundation.ts:130,741-742`.
- The phase clock (1460 ticks) and opportunity projection are live (`engine/clock.ts:20`, `core/calendar.ts:30`, `observe-views.ts:1970`). [[lat.md/simulation#Simulation core#Phase clock]]

## What is broken or missing for an AI agent

- The chain view is a **count over duty rows**, not a per-lot custody chain: it cannot tell the agent which `lotId` is untraceable or which field-to-lot hop is missing. No `get_lot_provenance` tool exists. (F-02)
- `traceabilityComplete` (`food-safety.ts:182-204`) is not called by the observation builder, so `saleableLots` carries no `traceable` / `origin` field; the agent cannot pre-screen which lot will pass a residue check. (F-02)
- `get_chain_audit` and `record_chain_audit` fallback schemas are `['action']` and `['action','chainId','dutyId','evidenceTool','note','status']` respectively (`tools/input-schema-fallbacks.json`); the read tool is not offered as a `sell_spot` prerequisite. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- No `chainAuditAlerts()` source exists in the alert assembly, unlike the many other domain alerts. [[lat.md/tools#Agent tools#Observations]]

## How to fix

1. Add `traceable`, `originRef` and `custodyGaps` to each `saleableLots` entry, computed by `traceabilityComplete(lot)` plus the lot's `seedLotId`/`harvestReport`/`origin`/`processedFromLotId`.
2. Register a `get_lot_provenance(lotId)` read tool that returns the ordered custody hops for that lot and the exact `record_chain_audit` duty needed to close a gap.
3. Add a `chainAuditAlerts()` observation source with `enablingTool:'get_chain_audit'` and, on a missing gate, `enablingTool:'record_chain_audit'`.

## Evidence

`observe.ts:1179-1249`; `observe-views.ts:310-377,630-647,1960-1972`; `foundation.ts:130,741-742`; `food-safety.ts:182-204`; `tools/input-schema-fallbacks.json`. Fixed-seed probe unavailable (EIO on `cli/commands/report.ts` and `smoke.ts`), so no runtime observation payload was captured.
