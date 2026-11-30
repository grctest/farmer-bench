# Stage 1: Identity, service id and discovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` with `source=paid_weather_service`; topics `weather|heat|cold|storm|frost`. |
| Exported schema | `info-advice.ts#infoAdviceToolEntries:232` registers once (order 54, phase `*`); weather topics in description (:270). |
| Registration / availability | Spread once into `registry.ts#TOOL_REGISTRY:579`; `#TOOL_BY_NAME:636` rejects duplicates; `#exportToolSchemas:807` publishes schema. |
| Handler / dispatcher | `dispatcher.ts#invokeTool` → validation → handler; `adviceSource('paid_weather_service')` resolves profile. |
| Engine mutation | Provisional observation; no staged signal for weather topics. |
| Scheduler / Night caller | `finance-system.ts:146` for market topics only. |
| Persisted state / invariants | `adviceReads`, `adviceRequestKeys` persist. |
| Observation / alert | Fee, accuracy 0.82, bias 0.01, lag 0, freshness 3 returned (:620-657); source list at :385-391. |
| Ledger / NAV settlement | 2,000¢ per visit posts when not subscription-covered. |
| Exact source symbols | `info-network.ts#PUBLISHED_ADVICE_SOURCES:53-73,125-133`; `info-advice.ts#infoAdviceToolEntries`. |

## Stage-specific reality

`paid_weather_service` carries 0.82 accuracy, 0.01 bias, 2,000¢ fee, 0-day lag and 0 owner-hours. `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) are distinct entries with different `kind` values, reachable through the same `get_advice` source list; no alias collapses them into the paid source.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Paid profile matches prompt | `info-network.ts:125-133` | source-verified | full |
| Free alternatives distinct | `info-network.ts:55-73` | source-verified | full |
| Exposed once with schema | `info-advice.ts:232`; `registry.ts:579,807` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

All three weather sources are exposed once with distinct profiles and no alias collapse.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
