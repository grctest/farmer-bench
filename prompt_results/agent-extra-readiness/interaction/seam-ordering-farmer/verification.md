# Verification

## What was verified (source-verified)

- `CANONICAL_SYSTEM_ORDER` places `scheduler` (index 3) before `agronomy` (index 4) (`tick.ts:33-50`).
- `runTick` iterates systems in order and validates strictly increasing canonical order (`tick.ts:87-120`, `144-163`); live caller `facade.ts:344`.
- `createAgronomySystem` writes `field.trafficable` (`agronomy.ts:1412-1416`, `1506`) and is registered at `systems.ts:187`.
- `runScheduler` reads `field.trafficable` (`scheduler/index.ts:893`, `1156`, `1626`, `1706`).
- Observation exposes trafficability (`observe.ts:367`, `observability.ts:550`, `601`, `2779`).

## What was not verified

- No seeded replay or 365-day run was executed; the one-phase lag is shown by source reasoning only. Runtime **not re-probed**; no dispatcher probe or model provider was used.

## rg/grep queries used (scoped to src/farmbench and lat.md)

- `trafficab` in `src/farmbench/**/*.ts`
- `runTick\(|createAgronomySystem|export function runScheduler` in `src/farmbench/**/*.ts`
- tick-ordering text in `lat.md/simulation.md`

## Evidence summary

| ID | Severity | Class | Symbol |
|---|---|---|---|
| SEO-H1 | High | source-verified | `tick.ts:33-50`; `scheduler/index.ts:893`; `agronomy.ts:1506` |
| SEO-M1 | Medium | source-verified | `tick.ts:144-163` |
| SEO-L1 | Low | source-verified | `lat.md/simulation.md:21` |

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against current source:

- SEO-H1: `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33-50`);
  assembly order (`src/farmbench/engine/systems.ts:171-192`); trafficable write
  (`src/farmbench/engine/agronomy.ts:1412-1416, 1506`); scheduler reads
  (`src/farmbench/engine/scheduler/index.ts:893, 1156, 1626, 1706`). Confirmed.
  Fix improved: agronomy itself reads scheduler-written work orders
  (`agronomy.ts:1418, 1630, 1653`), so the safe fix is to split the
  trafficability write into a pre-scheduler system, not to move all of
  agronomy.
- SEO-M1: `validateSystemOrder` (`tick.ts:144-163`); `facade.ts:330-332`.
  Confirmed; fix valid.
- SEO-L1: `lat.md/simulation.md:21`. Confirmed; fix valid.

Could not re-verify: any runtime drift from the ordering, because no seeded
replay or dispatcher probe was run. Runtime: not re-probed.

Queries used: grep `trafficable` over `src/farmbench/**/*.ts`; grep
`state.workOrders` in `engine/agronomy.ts`; grep `frozenPaused` in
`engine/machinery-system.ts`; reads of `engine/tick.ts`, `engine/systems.ts`,
`engine/facade.ts`, `engine/agronomy.ts`, `engine/observe.ts`,
`engine/machinery-system.ts`, `lat.md/simulation.md`.

Evidence-class summary: 3 source-verified findings; 0 committed-artifact,
0 runtime-probed, 0 historical; 0 invalidated, 0 superseded, 0 needs-runtime.
