# Stage 1 — Orientation

Question: does the agent see panel and structure condition, and can it act on it?

Status vs previous audit: the previous gap "no dedicated `get_structure_status`" is **resolved**.

## What works

- **source-verified** `get_structure_status` is registered
  (`src/farmbench/tools/registry/infrastructure.ts:475-503`). Each row carries `id`, `name`,
  `condition`, `capacity`, `capacityUnit`, `resaleValueCents`, `capacityFactor`
  (`energyCapacityFactor(condition)`), clamped `stormDamagePct`, `floodProtected`, `cause`
  and `enablingTool: 'repair_structure'`.
- **source-verified** `get_enterprise_status`
  (`src/farmbench/tools/registry/diversification.ts:424-503`) maps each energy site to
  `condition` from the matching structure, `capacityKw`, `performanceRatio`,
  `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay`,
  `lastSettledYearIndex`, decommission liability and `enablingTool: 'settle_energy_contracts'`.
  It also publishes `solarMjToday`/`windMs` and the economics table.
- **source-verified** `buildObservation` projects every structure with `condition`, resale,
  `stormDamagePct`, flood protection, `cause` and an enabling tool at or below condition 20
  (`src/farmbench/engine/observe-views.ts:2822-2842`). The asset watch adds a
  blocked/degraded/ok service state per structure (`observe-views.ts:2570-2587`,
  `MAX_ASSET_WATCH_ROWS = 48`).
- **source-verified** `get_nav_breakdown` publishes both holding and forced-liquidation
  components, including the `structures` bucket (`src/farmbench/tools/registry/observability.ts:1447-1521`).
- **source-verified** damage is actionable: `repair_structure` restores condition at a
  full-condition-proportional cost after a completed loader construct work order
  (`src/farmbench/tools/registry/machinery-repair.ts:502-646`, max 25 points per repair), and
  non-crop insurance can cover structures (`src/farmbench/engine/non-crop-insurance.ts`).

## Gaps

- **F4 [Medium]** `get_enterprise_status` and `settleEnergyContracts` still read
  `structure?.condition ?? 100` when a site's structure record is missing
  (`diversification.ts:480`, `src/farmbench/engine/diversified-enterprises.ts:954-955`).
- **N7 [Low]** `get_structure_status` keeps a `structureId` argument in its schema but the
  handler ignores it and returns every structure (`infrastructure.ts:481-502`).
- **N8 [Low]** `get_nav_breakdown`'s `section` filter is unreachable through the provider
  schema, so the zones/lots/heads lists share one cursor (`observability.ts:1470-1481`).
- **N9 [Low]** The per-site expected output at current condition is not published:
  `conditionFactor` is shown but not expected kWh/revenue, and `energyPaybackYears`'s
  condition-aware branch has no caller (`diversified-enterprises.ts:384-425,834`).

## Fix

- Treat a missing site structure as condition 0 or refuse with `PRECONDITION_FAILED`
  (F4).
- Filter `get_structure_status` by `structureId` (N7); allow `section` on
  `get_nav_breakdown` (N8).
- Publish `expectedKwhAtCondition` and `expectedRevenueAtCondition` beside
  `conditionFactor`, and call the condition-aware payback with the site (N9).
