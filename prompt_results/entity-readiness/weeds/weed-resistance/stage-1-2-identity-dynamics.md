# Stages 1–2: Identity/state and live dynamics (weed-tool ladder and resistance)

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 1 — Identity and state

Resistance is not a single scalar; it is derived from persisted evidence plus per-field stamps:

- Spray resistance is a pure function of completed work orders:
  `fieldMoaResistance(workOrders, fieldId)` (`src/farmbench/engine/agronomy.ts:617-726`).
- Mechanical resistance is stamped on the field as
  `FieldState.weedResistance?: WeedResistanceStamp` (`src/farmbench/engine/crop-operations.ts:149-163`).
- Spatial zones keep `resistanceByMoa` (`spatial-nutrients-spray-health.ts:205`, `:880`).

Reads are state-derived and bounded:
`weedRiskView.resistance` / `alerts` in `get_field_status`
(`src/farmbench/tools/registry/observability.ts:408`, `421-432`, `445`),
the `weed:{field}:resistance` alert (`observe-alerts.ts:2148-2162`), and
`scout_field` (`tools/registry/field-work.ts:681-990`). The 0..1 bound is asserted by
`assertFieldChemicalState` (`state/invariants.ts:637-640`).

Verdict stage 1: **partially functional** — the state is exposed, but it is split across three stores (see WR-01).

## Stage 2 — Dynamics and live callers

`resistanceFactorAfterSpray` (`src/farmbench/engine/application-constraints.ts:1805-1826`)
implements: under-dose `+0.15`, same-mode streak `>= RESISTANCE_SAME_MODE_TRIP (2)`
adds `0.1 * (streak - 2 + 1)`, tank-mix conflict `+0.05`, clamped 0..1. Constants at
`:1794-1797`.

Live callers:
- `agronomy.ts:663` and `:714` inside `fieldMoaResistance` (the production path used
  by the spray gate, pest quality, alerts and invariants).
- `spatial-nutrients-spray-health.ts:861` inside `applySprayToZones`.
- `pests.ts:1218` inside `projectResistanceTrajectory` (advisory; see stage 3).

The penalty is real: `fieldMoaResistance` feeds pest quality
(`agronomy.ts:1653`), the `RESISTANCE_LIMIT` spray gate
(`tools/registry/field-work-resistance.ts:24`, `256-268`), alerts
(`observe-alerts.ts:2148-2162`), and the invariant (`invariants.ts:637-640`).

Nuance: the mechanical stamp path (`weedResistanceForOrder`,
`crop-operations.ts:178-249`) uses `resistanceStampAfterPass`, not
`resistanceFactorAfterSpray`, and its result is not read by the spray gate
(WR-01).

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Spray resistance | `fieldMoaResistance` (`agronomy.ts:617-726`) | source-verified |
| Mechanical stamp | `field.weedResistance` (`crop-operations.ts:149-163`, `178-249`) | source-verified |
| Zone resistance | `resistanceByMoa` (`spatial-nutrients-spray-health.ts:205`, `880`) | source-verified |
| Core helper | `resistanceFactorAfterSpray` (`application-constraints.ts:1805-1826`) | source-verified |
| Constants | `RESISTANCE_SAME_MODE_TRIP=2`, `RESISTANCE_UNDERDOSE_INCREMENT=0.15` (`:1794-1797`) | source-verified |
| Callers | `agronomy.ts:663`, `714`; `spatial...:861`; `pests.ts:1218` | source-verified |
| Spray gate | `field-work-resistance.ts:24`, `256-268` | source-verified |
