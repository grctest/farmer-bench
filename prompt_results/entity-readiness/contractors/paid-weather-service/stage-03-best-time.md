# Stage 3: Best time to engage

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` (0-day lag, 2,000¢), `harvest` work order. |
| Exported schema | `expiresAt`, `freshnessDays`, `forecast`, `minTempC` returned. |
| Registration / availability | Registered once; `ADVICE_FRESHNESS_DAYS=3` (:69). |
| Handler / dispatcher | `advisedLagDays` from state (:456-461); `expiresAt = current+3` (:530); `activeAdviceReads` filters by expiry (`info-state.ts:240-250`). |
| Engine mutation | Harvest gate reads fresh paid frost advice within expiry. |
| Scheduler / Night caller | `finance-system.ts:146` for market topics. |
| Persisted state / invariants | `AdviceRead.expiresAt` persists. |
| Observation / alert | Fee, accuracy, freshness and free alternatives disclosed before subscribing. |
| Ledger / NAV settlement | 2,000¢ per visit; fee waived if `weather_premium` covers the source. |
| Exact source symbols | `info-advice.ts:69,456-461,530`; `info-state.ts#activeAdviceReads:240`; `registry-work-orders.ts:442`. |

## Stage-specific reality

A 0-day lag makes the paid forecast immediately readable, but it is useful only for three days — best practice is to buy it on the morning of a work window. The agent can see the fee, accuracy, freshness and the free alternatives before subscribing. The harvest frost gate only consumes reads still inside `activeAdviceReads` expiry, so a stale forecast is rejected (PW-03 names the fee ambiguity, not a freshness failure).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Freshness enforced | `info-advice.ts:530`; `info-state.ts:240-250` | source-verified | full |
| Free alternatives visible before subscribing | `info-advice.ts:385-391` source list | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Freshness is enforced and the paid/free comparison is available before subscribing.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
