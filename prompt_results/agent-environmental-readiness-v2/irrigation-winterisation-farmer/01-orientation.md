# 01 — Orientation: irrigation presence, winterisation status and deadline

**Verdict: works, with one aggregate leak (F-04).** A new agent can discover that a field has an
irrigation system and what its winterisation standing is from three public surfaces. The
observation aggregate `infrastructure.winterisation.dueCount` is not gated by
`hasIrrigationSystem` and counts dryland fields after day 280.

## What the agent can call

| Surface | Tool / anchor | Exposes |
|---|---|---|
| Dedicated read | `get_winterisation_status` (`src/farmbench/tools/registry/infrastructure.ts:624`) | `deadlineDay`, `burstRepairCostCents`, per-field `winterised`, `overdue`, `dueDay`, `daysUntil`, `winterisedDay`, `burstActive`, `burstUntilDay`, `enablingTool` |
| Water read | `get_water_status` (`src/farmbench/tools/registry/water.ts:118`) | per-field `winterisation { winterised, overdue, dueDay }` and `burst` |
| Observation | `get_observation` → `infrastructure.winterisation` (`src/farmbench/engine/observe-views.ts:4230`) | `deadlineDay`, `dueCount`, `burstCostEstimateCents`, `forecastMinC`, `freezeRiskTonight`, `exposureBand`, `basis: advisory-forecast`, `settlementInput: false` |
| Alert | `src/farmbench/engine/observe-alerts.ts:1516` | `winterisation:<field>` once a system exists and ≤14 days remain (medium) or overdue (high) |

Field-level burst state is also exposed on the field observation as `burstUntilDay`,
`burstRepairDaysRemaining` and `burstRepairEnablingTool`
(`src/farmbench/engine/observe-views.ts:5416`), and the `winterisation` interface is declared in
`src/farmbench/engine/observe.ts:4587`.

All three surface routes are gated by the one predicate
`src/farmbench/engine/water-rights.ts#hasIrrigationSystem` (water right `WR-<fieldId>`, well
`WELL-<fieldId>`, or a tracked `pivotUniformityPct`).

## Runtime evidence (seed 1, day 1, after `buy_water_right`)

`probes/probe-winterisation.seed1.out` → `orientationDay1`:

```json
"get_winterisation_status": {
  "deadlineDay": 280,
  "burstRepairCostCents": 65000,
  "enablingTool": "winterise_irrigation",
  "fields": [{
    "fieldId": "F-001", "winterised": false, "overdue": false,
    "dueDay": 280, "daysUntil": 279, "winterisedDay": null,
    "burstActive": false, "burstUntilDay": null,
    "enablingTool": "winterise_irrigation"
  }]
}
```

`get_water_status.fields[0].winterisation` returns the same `{ winterised: false, overdue: false,
dueDay: 280 }`, and `get_observation` returns the aggregate block with
`burstCostEstimateCents: 65000` and `freezeRiskTonight: true`.

The default `createRun({ seed: '1' })` farm has **one field (`F-001`, `home_yard`) and no
water right** (`hasIrrigationSystem` false), so the agent must first call `buy_water_right`
(117,500 c for `domestic_well`, 1 year) before any irrigation-winterisation surface shows a
field. That is the correct entry point: a dryland farm has nothing to winterise.

## What works

- Presence gating is correct and shared: `hasIrrigationSystem` returns `false` for a dryland
  field, `true` for a pivot marker, a `WR-<fieldId>` right or a `WELL-<fieldId>` well, and
  `false` for a right belonging to another field (`runtime-probed`, `pure.hasIrrigationSystem`).
- The deadline and the 65,000 c burst bill are visible on day 1, months ahead of the decision.
- The pre-deadline alert fires on day 266 with a 14-day warning and names the enabling tool
  (`runtime-probed`, `deadline.alertDay266`).

## What is broken or missing

**F-04 (Medium) — observation `dueCount` counts dryland fields.** `observe-views.ts:4235`
computes `dueCount` as `state.fields.filter((field) =>
winterisationStatus(...).overdue).length` with no `hasIrrigationSystem` guard. On seed 1 day
281 a farm with **no water right** returns `dueCount: 1` while `get_winterisation_status`
returns `fields: []` (`runtime-probed`, `deadline.drylandDay281`). The agent is told one system
is overdue when none exists.

**F-03 (Medium) — servicing a home-yard dryland field creates the system it should not have.**
`get_winterisation_status` lists no fields, but `manage_water_ops action:pivot` on that same
dryland field returns `OK`, charges 6,000 c and sets `pivotUniformityPct = 95`, which flips
`hasIrrigationSystem` to `true` and exposes the field to the burst liability (ad-hoc dispatcher
probe, seed 1). See [03-close-out-action.md](03-close-out-action.md).

**Per-field winterised state is not in `get_observation`.** The observation only carries the
aggregate + forecast; an agent scanning the observation alone cannot tell which field is
winterised. It must call `get_winterisation_status` or `get_water_status`. This is documented as
an advisory block (`basis: advisory-forecast`, `settlementInput: false`), so it is a
convenience gap rather than a correctness bug.

## How to fix

- In `src/farmbench/engine/observe-views.ts#projectInfrastructureView`, gate `dueCount` the same
  way the per-field alert does:
  ```ts
  state.fields.filter((field) =>
    hasIrrigationSystem({ ...(state.water === undefined ? {} : { water: state.water }),
      fieldId: field.id, ...(field.pivotUniformityPct === undefined ? {} : { pivotUniformityPct: field.pivotUniformityPct }) }) &&
    winterisationStatus({ ... }).overdue).length
  ```
- Optional: add `winterisedFields: state.fields.filter(hasIrrigationSystem).map(...)` to the
  observation block for parity with `get_winterisation_status`.
- Regression: seed 1, no water right, day 281 → observation `dueCount === 0`; after
  `buy_water_right`, `dueCount === 1`.

