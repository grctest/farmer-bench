# Stage 8: Cancellation and failures

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, subscription tool. |
| Exported schema | Closed topic/source enum; unsupported topics rejected before charge. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `DUPLICATE_ADVICE_REQUEST`, `INVALID_TOPIC`, `UNKNOWN_ID`, `NO_OPERATOR`, `STALE_ADVICE`, `INSUFFICIENT_FUNDS` codes; guards precede posting (:361-419). |
| Engine mutation | Rejected paths return unchanged state. |
| Scheduler / Night caller | No pending signal staged on rejection. |
| Persisted state / invariants | No request-key entry added on rejection. |
| Observation / alert | Specific codes in `tool-codes.ts`. |
| Ledger / NAV settlement | Fee charged only after guards; no refund/mint path. |
| Exact source symbols | `info-advice.ts:361-419`; `tool-codes.ts` codes. |

## Stage-specific reality

Lapsing a subscription or failing a request is non-destructive: unsupported topics, insufficient cash, duplicates and no-operator conditions are rejected with specific codes before any charge. No path charges the fee while dropping the forecast; guards leave cash and NAV intact.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Specific rejection codes | `tool-codes.ts`; `info-advice.ts:361-419` | source-verified | full |
| No charge on failure | guards precede posting | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Failure modes are specific, non-destructive and fee-safe.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
