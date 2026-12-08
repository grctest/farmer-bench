# Verification — controlled-drainage-retention farmer

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**.

## What was verified

- Retention is consumed by the field weather tick:
  `src/farmbench/engine/agronomy-field-weather.ts:308-327`.
- Effective coefficient composes all management: `tile-drainage.ts:185-203`.
- Retention is published: `observe-views.ts:562`, `infrastructure.ts:931`.
- Outlet tools mutate state: `water-operations.ts:665-666`, `:305`.
- Trafficability reads drained soil water: `agronomy.ts:1401-1416`.
- Retention is keyed to controlled mode + `outletSetDay`, not blocked days:
  `water-operations.ts:712-715`.

## What was not verified

- Economic work-window/yield cost vs an open outlet (no runtime).
- Combined controlled-and-blocked behavior on a real season.

## Queries run

- `controlledDrainageRetention|effectiveDrainageCoefficientMmPerDay|drainageTrafficabilityGain`
- `outletSetDay|outletControl|outletBlocked`

## Evidence summary

Physics and reopening are fully functional; retention semantics are the one
Medium gap. The prompt's "retention unpublished" caveat is stale.

## Enhancement pass

Re-verified against current source: retention helper (`water-operations.ts:703-716`), outlet block
mutation (`tools/registry/water-operations.ts:274-305`, `tile-drainage.ts:171-177`), effective coefficient
and its frozen current day (`tile-drainage.ts:8-18,185-203,491-496`), field weather consumption
(`agronomy-field-weather.ts:308-328`), publication (`observe-views.ts:556-571`, `infrastructure.ts:924-949`),
and ponding (`tile-drainage.ts:346-354`).

Could not be verified: the work-window/yield/NAV delta of retention versus an open outlet (runtime not
re-probed).

Queries used: `controlledDrainageRetention|effectiveDrainageCoefficientMmPerDay|drainageTrafficabilityGain`,
`outletSetDay|outletControl|outletBlocked`, `outletControlFactor`, `setDrainageBlocked|setOutletBlocked`
(scoped to `src/farmbench`, `*.ts`).

Evidence-class summary: all material claims source-verified; no committed-artifact or runtime-probed
evidence added; historical none.
