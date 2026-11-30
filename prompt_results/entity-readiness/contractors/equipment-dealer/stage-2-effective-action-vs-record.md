# Stage 2: Effective action versus record

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(topic=equipment)` → `buy_machine(recommendationId)`; quote tools in `machinery-repair.ts`/`machinery-auction.ts`. |
| Exported schema | `get_advice` closed schema; `buy_machine` admits `recommendationId` (:959). |
| Registration / availability | Registered once each; no shadow entry. |
| Handler / dispatcher | `dealerEquipmentRecommendation` (:37-80) builds `{equipmentId,newOrUsed,confidence}`; `get_advice` persists it (:487-495,542). |
| Engine mutation | `buy_machine` validates `recommendation.equipmentId` and `newOrUsed` against the purchase before applying (:988-1004), then stamps `recommendationConsumed` (:1245-1249). |
| Scheduler / Night caller | Lead time queues the delivery; financing priced at purchase. |
| Persisted state / invariants | `AdviceRead.recommendation`; machine inventory and ledger. |
| Observation / alert | `enablingTool:'buy_machine'` returned with recommendation (:649). |
| Ledger / NAV settlement | Purchase posts once; no machine minted without payment. |
| Exact source symbols | `equipment-advice.ts#dealerEquipmentRecommendation`; `machinery.ts#buy_machine:959-1004`; `quote.ts#equipmentDealerQuote:55`. |

## Stage-specific reality

Dealer advice is consequential: the recommendation is consumed by `buy_machine` with id/newOrUsed checks, so it is not a returned message only. The quoted price path, however, has two authorities: the live `catalog`/`machinery` prices and the new `equipmentDealerQuote` authority which has no caller (M-1). A single caller-proof quote entry point is absent even though the module now exists.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Advice changes a real purchase decision | `machinery.ts:959-1004,1245-1249` | source-verified | full |
| `equipmentDealerQuote` unwired | `quote.ts:55-117`; no repo caller | source-verified | partial — M-1 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **M-1 (Medium)** — `equipmentDealerQuote` exists but is not called by any dealer tool.

## Stage verdict

Advice is effective through `buy_machine`, but the advertised single quote authority is unwired.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
