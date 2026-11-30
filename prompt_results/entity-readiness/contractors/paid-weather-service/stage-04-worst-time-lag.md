# Stage 4: Worst time to engage and freshness consequences

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `harvest` work order. |
| Exported schema | `observedAt` stays current day; lag carried by `dueAt`/`decisionUsableAt` only for staged market topics (:525-529). |
| Registration / availability | Registered once; expiry filter live. |
| Handler / dispatcher | `activeAdviceReads` drops expired reads (`info-state.ts:240-250`); stale `adviceReadId` rejected (`STALE_ADVICE`, :291). |
| Engine mutation | A stale paid frost read no longer gates harvest; engine `workWindowGate` still gates on real weather. |
| Scheduler / Night caller | `finance-system.ts:146`. |
| Persisted state / invariants | Read expiry persists; no relabel path. |
| Observation / alert | `expiresAt`, `freshnessDays`, `provisionalLabelDay` returned. |
| Ledger / NAV settlement | Fee not refunded on staleness; no cash minted. |
| Exact source symbols | `info-advice.ts:525-529,291`; `info-state.ts:240-250`; `registry-work-orders.ts:442`. |

## Stage-specific reality

Buying a forecast before a multi-day gap wastes the fee: after `expiresAt` the read is dropped by `activeAdviceReads`, so it cannot gate harvest. A stale report cannot be relabelled fresh — expiry derives from `expiresAt` in persisted state, not a caller label. A paid forecast does not override the actual weather state: the engine's `workWindowGate` is always consulted first (`registry-work-orders.ts:420-436`); paid advice only adds a frost block while fresh.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Stale read cannot gate harvest | `info-state.ts:240-250`; `registry-work-orders.ts:442` | source-verified | full |
| No relabel path | `info-advice.ts:525-529` | source-verified | full |
| Engine weather overrides paid advice | `registry-work-orders.ts:420-436` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Freshness consequences are real and the paid forecast never overrides actual weather state.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
