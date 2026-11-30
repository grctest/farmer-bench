# Stage 9: Interaction with fields, herds, machines and staff

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(weather)`, `harvest` work order, sensor state. |
| Exported schema | No field/herd mutation arguments. |
| Registration / availability | Registered once; frost read consumed by work-order gate. |
| Handler / dispatcher | `weatherSensorMultiplier(info.sensors, current)` (:462-467); work-order gate reads `AdviceRead.minTempC` (`registry-work-orders.ts:448-452`). |
| Engine mutation | No weather/field state mutated by a read; work order blocked, not destroyed. |
| Scheduler / Night caller | Work-order scheduling consults fresh advice; `finance-system.ts:146` for market topics. |
| Persisted state / invariants | Sensor, subscription and advice state persist. |
| Observation / alert | `observationFidelity`, forecast and alerts returned. |
| Ledger / NAV settlement | Fee and work-order costs post separately; no hidden labour gate. |
| Exact source symbols | `info-advice.ts:462-467`; `registry-work-orders.ts:442-466`. |

## Stage-specific reality

Advice touches work-window decisions, sensors and cash — not field/herd biology. Reading a forecast does not silently mutate weather state; it only adds a fresh frost block to harvest work orders through the documented `minTempC`/`frostHarvestGate` path. There is no hidden machine-capacity gate beyond the work decisions it informs.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Work orders consume fresh paid advice | `registry-work-orders.ts:442-466` | source-verified | full |
| Read does not mutate weather state | `weatherAdviceGround` read-only | source-verified | full |
| No hidden capacity gate | work-order capacity is separate | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Interaction is limited to the documented advice→work-window path; no hidden mutation or capacity gate exists.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
