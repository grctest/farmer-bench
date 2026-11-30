# Stage 7: Service quality and gates

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(weather topics)`, `harvest` work order. |
| Exported schema | `storm`, `frostGate`, `heatRisk`, `forecast` returned. |
| Registration / availability | Registered once. |
| Handler / dispatcher | Fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1,flags)` (:462-486) feeds `adviceObservation` and `publishedForecast` (:514-524,184-209). |
| Engine mutation | Fresh paid frost read blocks harvest (`FROST_RISK`, `registry-work-orders.ts:442-466`); heat sets `heatRisk` label only. |
| Scheduler / Night caller | `finance-system.ts:146` for market topics. |
| Persisted state / invariants | `AdviceRead.minTempC` persists, enabling the frost gate. |
| Observation / alert | `heatRisk` boolean, `storm`, `frostGate`, forecast confidence returned. |
| Ledger / NAV settlement | No cash effect from a false forecast other than the fee. |
| Exact source symbols | `info-advice.ts:462-486,514-524`; `registry-work-orders.ts:442-466`. |

## Stage-specific reality

The accuracy/bias draw and each multiplier are applied, and a low sensor multiplier degrades the published band; the chain tightens forecast confidence intervals but never a physical storm/frost probability (PW-04). Heat/cold indices and the storm flag are notices — only frost has a real work-order consequence; a false storm forecast has no defined consequence beyond the fee (PW-01 residual).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fidelity chain applied | `info-advice.ts:462-486` | source-verified | full |
| Chain tightens band, not physical risk | `publishedForecast:184-209` | source-verified | partial — PW-04 |
| Frost gates work; storm/heat do not | `registry-work-orders.ts:442-466` vs `:420-436` | source-verified | partial — PW-01 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **PW-01 (Medium)** — Storm/heat alerts advisory-only.
- **PW-04 (Low)** — Chain is a confidence tightener.

## Stage verdict

Frost quality is consequential; the rest of the weather surface is advisory-only or band-tightening.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
