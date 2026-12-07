# Stage 6 — Observation and alerts

Goal: status/scouting tools disclose inventory, rate, window and the next enabling tool.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Variety ranking read tool | `registry/observe.ts:1633` `rankVarietiesCanonical` | source-verified |
| Order-time ranking in planting tools | `registry-work-order-planting.ts:1651` | source-verified |
| Variety ids exposed | `registry/info-economy.ts:853`; `registry/observability.ts:1767` | source-verified |
| Population band / result read | `registry/w3-read-tools.ts:101`, `:381` | source-verified |
| Seed population persisted for later reads | only `populationFactor` (`state/invariants.ts:985-987`) | source-verified |

## Trace

Agents can rank varieties for a crop and read the population band before planting. After planting, the stand exposes a factor, not the seeds/acre.

## Assessment

Discovery is decent, but post-planting reconciliation is weak (SV-02). Stage verdict: **partially functional**.
