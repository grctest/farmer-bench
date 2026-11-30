# Stage 2: What it actually does versus what it records

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(topic=weather|frost|storm|heat|cold)`; `harvest` work order reads paid frost advice. |
| Exported schema | Weather topics admitted; `minTempC`, `forecast`, `storm`, `frostGate` in tool data. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `weatherAdviceGround` derives real truth (:102-151); `publishedForecast` tightens confidence (:184-209). |
| Engine mutation | No delivered signal staged; `registry-work-orders.ts:442-466` reads fresh paid frost advice to gate harvest. |
| Scheduler / Night caller | Night only delivers market-topic signals. |
| Persisted state / invariants | Provisional `AdviceRead` persists; no `deliveredSignals` entry for weather. |
| Observation / alert | `decisionUsable:false`, `provisional:true` for weather reads (:628-639). |
| Ledger / NAV settlement | Fee posts; no work-order effect from the returned forecast itself. |
| Exact source symbols | `info-advice.ts#weatherAdviceGround:102#publishedForecast:184`; `registry-work-orders.ts:442-466`. |

## Stage-specific reality

A paid forecast changes one real decision: a fresh frost read blocks harvest through `FROST_RISK` (`registry-work-orders.ts:442-466`) — this is new and resolves part of PW-01. However, weather reads stage no delivered signal (`pending` only for market topics), so the forecast is a same-day provisional observation with `decisionUsable:false` (PW-02), and storm/heat alerts do not gate work orders.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Paid frost advice gates harvest | `registry-work-orders.ts:442-466` | source-verified | full (new) |
| No delivered weather signal | `info-advice.ts:564-575,628-639` | source-verified | partial — PW-02 |
| Storm/heat advisory-only | work-order paths use `workWindowGate` directly | source-verified | partial — PW-01 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **PW-01 (Medium)** — Only frost gates work; storm/heat do not.
- **PW-02 (Medium)** — Weather topics produce no decision-usable signal.

## Stage verdict

The forecast now changes a harvest decision, but only via a fresh frost read; most weather advice remains provisional.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
