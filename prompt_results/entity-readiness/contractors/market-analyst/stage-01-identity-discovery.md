# Stage 1: Identity, service id and discovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` with `source=market_analyst`; topics `price|yield|basis|hta|options|supply_shock|buyer_reputation`. |
| Exported schema | `info-advice.ts#infoAdviceToolEntries:232` registers once (order 54, phase `*`, `readOnly:false`); aliases `source`/`sourceId`/`source_id` (:273). |
| Registration / availability | Spread once into `registry.ts#TOOL_REGISTRY:579`; `#TOOL_BY_NAME:636` rejects duplicates; `#exportToolSchemas:807` publishes schema. |
| Handler / dispatcher | `dispatcher.ts#invokeTool` → validation/normalization → handler; `adviceSource('market_analyst')` resolves profile. |
| Engine mutation | No immediate mutation beyond reading state; staged signal delivered at `dueAt`. |
| Scheduler / Night caller | `advanceAdviceNight` via `finance-system.ts:146` delivers pending signals. |
| Persisted state / invariants | `adviceRequestKeys`, `adviceReads`, `deliveredSignals` persist. |
| Observation / alert | `info-advice.ts:620-657` returns fee, accuracy, bias, conflict flag, lag, freshness, standing band. |
| Ledger / NAV settlement | 50,000¢ fee posts once (unless subscription-covered). |
| Exact source symbols | `info-network.ts#PUBLISHED_ADVICE_SOURCES:115-123`; `info-advice.ts#infoAdviceToolEntries`. |

## Stage-specific reality

The `market_analyst` entry carries exactly 0.60 accuracy, 0.10 bias, 50,000¢ fee, 1-day lag, 0.25 owner-hours and `sellsRecommendation:false`. No alias collapses it into the dealer or weather service (distinct `kind:'analyst'`). The no-conflict posture is discoverable in tool data.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Published profile matches prompt | `info-network.ts:115-123` | source-verified | full |
| Exposed once with schema | `info-advice.ts:232,273`; `registry.ts:579,807` | source-verified | full |
| No alias collapse | distinct `kind` values | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Analyst identity and no-conflict posture are exposed once and discoverable.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
