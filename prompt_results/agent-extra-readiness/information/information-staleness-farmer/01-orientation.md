# 1. Orientation

Prompt question: **do `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools?**

## What the docs promise

- `lat.md/information-programs.md#Information dating`: every dated artifact carries its own date arithmetic so staleness is explicit.
- `lat.md/crops.md#Precision imagery and decision support`: `imageryAlerts` surfaces stale readings; the three imagery tools are `order_imagery`, `apply_imagery_prescription`, `get_imagery_status`.
- `lat.md/information-programs.md#Advice and rumours`: `adviceAlerts` warns on retained reads near expiry, naming `get_advice` as the enabling tool, and `get_advice` publishes those alerts beside the read.

## Trace

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) is the observation tool's core (`src/farmbench/tools/registry/observe.ts#get_observation`).
  - Field imagery is projected by `src/farmbench/engine/observe-views.ts#imageryObservation` (line 4868): `orderId`, `orderedYearIndex`, `orderedDay`, `validUntilDay`, `validUntilYearIndex`, `fresh`, `daysToExpiry`, `nitrogenFactor`, `irrigationFactor`, and `enablingTool` (`apply_imagery_prescription` when fresh, `order_imagery` when stale).
  - Alerts fan-in includes `...imageryAlerts(state)` (`observe-views.ts:7618`).
  - `info.adviceReads` (`observe.ts:5743`) maps `activeAdviceReads`, publishing `observedAt`, `ageDays`, `expiresAt`, `deliveredLagDays`, `chargedCostCents`, `questionFit`, and `info.enablingTool: 'get_advice'`.
- `get_imagery_status` (`src/farmbench/tools/registry/imagery.ts#get_imagery_status`) returns every order with `expiresAt`, `daysToExpiry`, `fresh`, `advice`, plus `stale`, `expiringSoon`, `alerts`, and `enablingTool: 'order_imagery'`.
- `get_advice` (`src/farmbench/tools/registry/info-advice.ts#get_advice`) returns `expiresAt`, `freshnessDays`, `adviceReads`, `alerts`, and `enablingTool: 'get_advice'`.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts#get_field_status`) does **not** include the per-field `imagery` block — the imagery view lives only in `get_observation().fields[]` (and `get_imagery_status`).

## Runtime probe (seed 1)

- `get_observation` on day 1 after `order_imagery` returned `fields[0].imagery = { orderId: "IMG-F-001-0-1-1", validUntilDay: 15, validUntilYearIndex: 0, fresh: true, daysToExpiry: 14, enablingTool: "apply_imagery_prescription" }`.
- On day 13 `get_observation` returned the pre-expiry imagery alert with `enablingTool: "order_imagery"` and `daysToExpiry: 2`.
- After `get_advice`, a status call (`get_advice {}`) exposed `adviceReads` with `expiresAt` and, on day 2, a pre-expiry alert with `enablingTool: "get_advice"`.

## Verdict

**Works for imagery and advice; minor gap for `get_field_status`.**

- The dated imagery record, its expiry date and enabling tool are surfaced before action via `buildObservation`, `get_imagery_status` and the alert fan-in.
- Advice reads and `expiresAt` appear in `buildObservation().info.adviceReads` and in `get_advice`.
- `get_field_status` omits the imagery block, so an agent that reads field detail first does not see the reading's freshness there (it must use `get_observation().fields[]` or `get_imagery_status`).
- `buildObservation` can throw if a retained advice read carries an unknown `sourceId` (`adviceQuestionFit` → `adviceSource`), observed via the `enh-w43` fixture using `'extension'`.

## Evidence

- `source-verified`: `observe-views.ts#imageryObservation`, `observe-views.ts:7618`, `observe.ts:5743`, `tools/registry/imagery.ts#get_imagery_status`, `tools/registry/info-advice.ts#get_advice`, `tools/registry/observability.ts#get_field_status`.
- `runtime-probed`: seed-1 `get_observation` / `get_imagery_status` / `get_advice` outputs above.
