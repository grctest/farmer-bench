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
