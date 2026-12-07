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
