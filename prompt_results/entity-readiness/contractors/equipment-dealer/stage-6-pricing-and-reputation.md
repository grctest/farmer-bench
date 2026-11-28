# Stage 6: Pricing and reputation

Re-audit of the equipment_dealer against current source for stage 6 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `infoAdviceToolEntries#get_advice` and machinery/loan/auction tools publish the dealer surface; no dedicated quote tool consumes equipmentDealerQuote (M-1 residual). |
| Exported schema | info-advice and machinery schemas admit topic/equipment/loan actions; `registry.ts#exportToolSchemas` publishes them once; the seller conflict is discoverable via adviceSource. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `info-network.ts#PUBLISHED_ADVICE_SOURCES` carries equipment_dealer (0.65/0.20/0c/0d/0.25h, seller conflict); `equipment-advice.ts#dealerEquipmentRecommendation` picks catalog stock; `quote.ts#equipmentDealerQuote:55` composes price/repair/relist/financing and ignores caller price keys. |
| Engine mutation | `machinery.ts#dealerRepairQuoteCents#AUCTION_RELIST_COST_CENTS#equipmentLeadTimeDays#resolveFactoryOptions` compute state-derived economics; `credit.ts#creditRateBps` prices dealer_financing at prime+rating spread over 1,095 days. |
| Scheduler / Night caller | New-machine lead-time queues (7/14/21/28/35/42 days) advance through runTick; used machines are immediate at condition 58 / 2,000 hours. |
| Persisted state / invariants | Machine assets and loan liabilities persist in machinery/finance state; invariant hub checks ledger and NAV. |
| Observation / alert | buildObservation publishes advice confidence, lead-time delivery day and quote/loan terms; enabling tools named for purchase. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | engine/info-network.ts#PUBLISHED_ADVICE_SOURCES#get_advice; engine/quote.ts#equipmentDealerQuote; engine/equipment-advice.ts#dealerEquipmentRecommendation; engine/machinery.ts#dealerRepairQuoteCents#AUCTION_RELIST_COST_CENTS#equipmentLeadTimeDays; engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS#creditRateBps; engine/negotiation.ts#counterpartyKind |

## Stage-specific reality

quote.ts derives price/repair/relist/financing from state and ignores caller price keys, but no tool calls it; 800 bps / 365-day loan is absent (M-2).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Dealer source identity and seller conflict discoverable | `info-network.ts#PUBLISHED_ADVICE_SOURCES; info-advice.ts#infoAdviceToolEntries` | source-verified | full |
| Single caller-proof quote authority is used by tools | `engine/quote.ts#equipmentDealerQuote:55-117` | source-verified | partial — H-1 residual (no caller) |
| 800 bps / 365-day equipment loan exists | `credit.ts#CREDIT_PRODUCT_TERM_DAYS:647#creditRateBps` | source-verified | partial — M-2 |
| Seller conflict is a graded bias draw | `equipment-advice.ts#dealerEquipmentRecommendation:47` | source-verified | partial — M-3 |
| Lead times exact and integer | `machinery.ts#equipmentLeadTimeDays` | source-verified | full |
| Machine assets and loan liabilities settle once | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |
| Standing-neutral by construction | `reputation.ts#COUNTERPARTY; negotiation.ts#counterpartyKind` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | partial |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | partial |
| Repeatable | partial |

## Findings

- **M-1 (Medium)** — equipmentDealerQuote now exists but is not called by any dealer tool (unwired authority)
- **M-2 (Medium)** — Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days

## Stage verdict

quote.ts ignores caller price keys, but is unwired; the 800 bps / 365-day loan is absent (M-2).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.
