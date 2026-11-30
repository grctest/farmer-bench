# Stage 1: Identity, service id and discovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` with `source=equipment_dealer` and `topic=equipment`; `buy_machine` consumes its recommendation. |
| Exported schema | `info-advice.ts#infoAdviceToolEntries:232` registers `get_advice` once (order 54, phase `*`, `readOnly:false`); schema admits `source`/`sourceId`/`topic`/`adviceReadId`/`recommendationId` fallbacks. |
| Registration / availability | Spread once into `registry.ts#TOOL_REGISTRY:579`; `#TOOL_BY_NAME:636` rejects duplicates; `#exportToolSchemas:807` publishes the schema. |
| Handler / dispatcher | `dispatcher.ts#invokeTool` → validation/normalization → `get_advice` handler; alias `stringArgAny(input,'source','sourceId','source_id')` (:273). |
| Engine mutation | `adviceSource('equipment_dealer')` resolves profile (:105-113); `dealerEquipmentRecommendation` builds a new/used recommendation. |
| Scheduler / Night caller | None for discovery; financing term read at `buy_machine` (:394-395). |
| Persisted state / invariants | `AdviceRead` with `recommendation` persisted; `adviceRequestKeys` dedupe. |
| Observation / alert | `get_advice` returns `conflictOfInterest:source.sellsRecommendation` (:352,646) — visible before commitment. |
| Ledger / NAV settlement | Advice fee 0¢; owner-hours charged; no cash posting. |
| Exact source symbols | `info-network.ts#PUBLISHED_ADVICE_SOURCES#adviceSource`; `info-advice.ts#infoAdviceToolEntries`. |

## Stage-specific reality

The `equipment_dealer` entry carries exactly the published 0.65 accuracy, 0.20 bias, 0¢ fee, 0-day lag, 0.25 owner-hours and `sellsRecommendation:true`. No alias collapses it into the analyst or weather source (distinct `kind:'dealer'`). The seller conflict is published in tool data before the agent acts.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Published profile matches prompt | `info-network.ts:105-113` | source-verified | full |
| Exposed once with schema | `info-advice.ts:232,270`; `registry.ts:579,807` | source-verified | full |
| Conflict discoverable before acting | `info-advice.ts:352,646` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Dealer identity and conflict are exposed once and discoverable.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
