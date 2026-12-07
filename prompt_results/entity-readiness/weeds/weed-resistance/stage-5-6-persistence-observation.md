# Stages 5–6: Cross-season persistence and observation/alerts

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 5 — Cross-season persistence

- **Spray resistance** persists across years: `fieldMoaResistance` explicitly
  iterates *prior-year* completed sprays before the current year
  (`agronomy.ts:622-669`), then current-year orders (`:670-720`). As long as
  completed work orders are retained in `FarmState.workOrders`, the penalty
  carries into the next season.
- **Mechanical resistance** is weaker across the year boundary:
  `weedResistanceForOrder` only accrues when
  `prior.yearIndex === completedClock.yearIndex`
  (`crop-operations.ts:201-209`); otherwise `accrued = 0`. The persisted stamp is
  overwritten each pass, so the same-mode streak restarts every year (WR-04, Low).
- **Zone resistance** persists in `zone.resistanceByMoa` and is committed back
  into fields (`crop-zone-commit.ts:834-860`).

A second season therefore does show the spray-resistance consequence of the first,
but not the mechanical-resistance consequence.

## Stage 6 — Observation and alerts

- `scout_field` publishes the cost-ordered ladder and reads resistance context
  (`tools/registry/field-work.ts:977-990`).
- `weedManagementAlerts` emits `weed:{field}:resistance` above 0.5 with
  `basis: 'persisted-state'`, `settlementInput: true` and
  `enablingTool: 'scout_field'` (`observe-alerts.ts:2148-2162`).
- `get_field_status.weedRisk` reports resistance, `WEED_RESISTANCE_LIMIT` and
  `WEED_RESISTANCE_BUILDING` (`observability.ts:408`, `421-432`).
- The spray booking refusal `RESISTANCE_LIMIT` names `scout_field`
  (`field-work-resistance.ts:256-268`).

Observation is complete for the spray store; it does not surface the mechanical
`field.weedResistance` stamp, consistent with WR-01.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Prior-year spray carry | `agronomy.ts:622-669` | source-verified |
| Mechanical yearly reset | `crop-operations.ts:201-209` | source-verified |
| Zone persistence | `crop-zone-commit.ts:834-860`; `spatial...:880` | source-verified |
| Alerts | `observe-alerts.ts:2148-2162` | source-verified |
| Status | `observability.ts:408`, `421-432` | source-verified |
| Spray refusal | `field-work-resistance.ts:256-268` | source-verified |
