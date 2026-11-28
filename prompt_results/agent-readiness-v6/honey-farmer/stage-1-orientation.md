# Stage 1 — Orientation — honey farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent must see colony strength, mite/withdrawal state, split readiness, winter risk, bloom calendar, buyer standing and enabling tools.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Engine / observation | Evidence |
|---|---|---|---|---|
| Exposed | `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees inspect`, `get_observation`, `get_profit_levers` | registered across bees/apiary/observe groups | `engine/bees.ts`, `engine/apiary-quality.ts`, `engine/observe.ts#buildObservation` | source-verified |
| Quality | `get_apiary_quality` | phase-free | site/forage/bloom/grade/labor from `apiary-quality.ts` | source-verified |
| Treatment guard | `get_bee_treatment_guard` | `tools/livestock/bees.ts:28` | live mite load, honey, withdrawal, condemnation warning | source-verified |
| Capability disclosure | `registry-livestock-bees.ts:87,173` | `choreCapacityBound`, `maxColonies` | ceiling now published (HNY-04 resolved) | source-verified |

## Trace

- **Exposed / reachable:** all orientation tools provider-visible and phase-free.
- **Executed / effective:** read-only projections of persisted colony/apiary state.
- **Observable / recoverable:** treatment guard and capacity bounds are actionable; alerts name enabling tools.
- **Settled / durable / repeatable:** no mutation; stable across ticks.

## What works
Both stale capacity-disclosure gaps are fixed; treatment guard is live.

## What is broken or missing
No orientation-stage finding.

## How to fix
None required.
