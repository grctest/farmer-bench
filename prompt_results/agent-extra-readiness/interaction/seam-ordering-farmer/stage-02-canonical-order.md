# Stage 2 — Canonical order

Trace `CANONICAL_SYSTEM_ORDER`; does it place producer systems (agronomy) before consumer systems (scheduler)?

## Verdict: Not functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `CANONICAL_SYSTEM_ORDER` |
| Registration/availability | exported `tick.ts:33` |
| Handler | n/a |
| Engine mutation | none |
| Scheduler/Night caller | `runTick` iterates it |
| Persisted state/invariants | none |
| Observation/alert | none |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/tick.ts:33-50` |
| Evidence class | source-verified |

## Trace

The array is:

`clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation` (`tick.ts:33-50`).

`scheduler` is index 3; `agronomy` is index 4. Agronomy is the only per-tick writer of `field.trafficable` (`agronomy.ts:1412-1416`, `1506`), and the scheduler is a reader (`scheduler/index.ts:893`, `1156`, `1626`, `1706`). So for this dependency the consumer precedes the producer.

This is also what `lat.md/simulation.md:21` documents ("clock through climate, scheduler, agronomy, livestock…"), so the ordering is intentional-looking but contradicts the producer-before-consumer guarantee the brief audits. See finding SEO-H1.
