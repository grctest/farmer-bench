# Stage 10: Settlement, ledger and NAV

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, subscription tool, work orders. |
| Exported schema | No caller-set amounts; fee from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | Fee posts once via balanced `postLedgerEntry` (:544-563); subscription fee posts separately. |
| Engine mutation | Ledger entries; cash from `accountBalanceCents`. |
| Scheduler / Night caller | `finance-system.ts:146` delivers market signals; no fee re-charge. |
| Persisted state / invariants | Ledger + subscription record survive ticks/year. |
| Observation / alert | `costCents`, `publishedCostCents`, `subscriptionWaiver` returned. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`/`#scoreFarmRun`. |
| Exact source symbols | `info-advice.ts:544-563`; `info-subscriptions.ts:46-58`; `ledger.ts#postLedgerEntry`. |

## Stage-specific reality

The 2,000¢ subscription/visit posts once through a balanced entry and cash/NAV reflect it at the same tick; `scoreFarmRun` accounts for it. No second path recharges the same read in source, and a work order blocked by a frost read does not mint or refund cash. Persistence across `runTick` and the year boundary is present.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fee posts once | `info-advice.ts:544-563` | source-verified | full |
| Cash/NAV reflect at same tick | `ledger.ts#accountBalanceCents:203`; `scoring.ts#computeNav:757` | source-verified | full |
| No double recharge | dedupe guards | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Settlement is single-post, balanced and durable.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
