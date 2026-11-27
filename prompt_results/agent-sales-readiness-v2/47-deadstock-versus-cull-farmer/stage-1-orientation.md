# Stage 1 — Orientation

The agent must see a mortality event, its disposal deadline and compliance state, and live cull candidates distinctly. Current source is much better than v1: `buildObservation` attaches a `sales` slice with `disposal` and `culls` arrays, and herd observation exposes standstill and withdrawal. The remaining issue is that the displayed deadline is state-derived while the enforced one is not (Stage 2).

## What works

- `SalesObservation` declares `disposal` ("deadstock disposal deadlines derived from carcass condition"; `src/farmbench/engine/observe.ts:682-690`) and `culls` ("cull candidacy, timing and the engine read quote"; `:680-681`), both attached via `salesView` at `:1216,1249`.
- `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:310`) builds `disposal` from death movements in `herd.movements` and `care.recentTasks` (`:569-600`), deriving severity from `healthPct`/`diseaseSeverity` (`:581-584`) and calling `deadStockDeadlineHours(severity)` (`:589`). `enablingTool:'manage_livestock'` is returned (`:595`).
- `culls` are built from `cullClassForHerd` (`:544-548`) with `cullClass`, `monthsLate`, `reason`, a `readQuoteCentsPerHead` and `enablingTool:'send_to_processing'` (`:554-566`).
- `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:1335-1397`) adds welfare band/premium, `readyForMarket`, `withdrawal.ticksRemaining`, `standstill.daysRemaining` and quarantined state (`:1362-1396`).

## What is broken or missing for an AI agent

- **The cull quote shown to the agent is a proxy, not the settlement quote.** `observe-views.ts:561-564` computes `readQuoteCentsPerHead = standing × (100 − monthsLate)`, ignoring species base price, `cullClass` multipliers and transport welfare. The live sale uses `defaultCullPriceCentsPerHead` + `cullPriceCurve` (`registry-livestock.ts:1277-1321`), so an agent planning from the observation sees a different number.
- `culls.enablingTool` is `send_to_processing` (`:565`), which routes to processing rather than the live `sellLivestock` path — the wrong action for this persona's healthy cull.
- **Death detection is conditional.** Disposal state is derived from `herd.movements` kind `death` (`:570-576`); in a standard run with no detailed movement recording a death may not appear, so the `disposal` slice can be empty even when a carcass exists. [[lat.md/livestock#Herds]]

## How to fix

- Have the `culls` slice call `cullQuoteForHerd` (`registry-livestock.ts:1213-1244`) or a shared engine pricer so `readQuoteCentsPerHead` equals the settlement quote, and set `enablingTool:'manage_livestock action:sell'`.
- Record death movements unconditionally at mortality so `disposal` is never silently empty.
- Add a `disposalAlerts` source to `buildObservation` carrying the enforced deadline hours and remaining hours, not just the published window.

## Evidence

Source-verified: `observe.ts:680-690,1216,1249`; `observe-views.ts:310,544-566,569-600`; `observe-alerts.ts:1335-1397`; `registry-livestock.ts:1213-1244,1277-1321`. Runtime probe unavailable (F-09).
