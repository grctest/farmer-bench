# Stage 6: Pricing and reputation

Checks quote authority, caller-proof fees and the 800 bps / 365-day loan claim.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` (order in `infoAdviceToolEntries`, domain `info`, phase M/A/E) with `sourceId: 'equipment_dealer'`, `topic: 'equipment'`; purchase via `buy_machine`, `lease_machine`, configure/repair/auction tools in machinery domain. |
| Exported schema | `get_advice` has a hand-written schema admitting sourceId, topic, signalRef/adviceReadId; `buy_machine` fallback admits machineId/equipmentId, used, financed, recommendationId, options/optionIds (`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS#DEALER_HANDLER_ARG_KEYS`). |
| Registration / availability | Each tool registered once; `TOOL_BY_NAME` duplicate guard; `equipment_dealer` appears only in `PUBLISHED_ADVICE_SOURCES`, not as a separate provider identity. |
| Handler | `tools/registry/info-advice.ts#infoAdviceToolEntries` → `dealerEquipmentRecommendation`; `tools/registry/machinery.ts#buy_machine` consumes `recommendationId`; repair quote `machinery.ts#dealerRepairQuoteCents`; financing `dealerFinancingTerms`. |
| Engine mutation | Advice read is persisted on `extendedSystems.infoNetwork.adviceReads` with a recommendation; `buy_machine` appends a machine with a delivery day and posts purchase/loan ledger entries; options and kits mutate machine configuration. |
| Scheduler / Night caller | Lead-time delivery is resolved by clock day/dayOrdinal checks in `buy_machine` and machinery Night passes (`machinery-system.ts#createMachinerySystem`); no dedicated dealer Night queue. |
| Persisted state / invariants | `state.machinery.machines`, `finance.termLoans`, `extendedSystems.infoNetwork.adviceReads`, `programsState.applications` funding keys; validated by `assertMachinery`/`assertAdviceState` and financial invariants via `assertStateInvariants`. |
| Observation / alert | `get_advice` reports source accuracy/bias/fee/lag/ownerHours and seller conflict; `get_machine_status`/`get_quote`-family reads publish delivery day, condition and options. |
| Ledger / NAV settlement | `postLedgerEntry` posts purchase cost, loan disbursement, repair quote, auction/relist fees (`AUCTION_RELIST_COST_CENTS = 7_500`) and financing fees; cash recomputed from ledger; `scoreFarmRun` counts machine assets and term-loan liabilities. |
| Exact source symbols | `equipment-advice.ts#dealerEquipmentRecommendation`; `machinery.ts#dealerRepairQuoteCents#AUCTION_RELIST_COST_CENTS`; `credit.ts#CREDIT_PRODUCT_TERM_DAYS#creditRatePct#creditRateBps`; `tools/registry/machinery.ts#dealerFinancingTerms`; `negotiation.ts#counterpartyKind` |

## Stage-specific reality

No `src/farmbench/engine/quote.ts` or `equipmentDealerQuote` symbol exists (H-1). Available authorities: `dealerEquipmentRecommendation` (`equipment-advice.ts`), `dealerRepairQuoteCents` (`machinery.ts:875`), `AUCTION_RELIST_COST_CENTS = 7_500` (`machinery.ts:1435`) and `creditRateBps('dealer_financing', rating, primePct)` (`credit.ts:677`). `dealerFinancingTerms` uses `CREDIT_PRODUCT_TERM_DAYS.dealer_financing = 1095` (`credit.ts:647`) and the rate is prime 8% plus rating spread 2.5/4/6% (`credit.ts:70-75,187-204`), i.e. 1,050/1,200/1,400 bps, not 800 bps over 365 days (M-2). `counterpartyKind` has no dealer branch and `COUNTERPARTY` has no dealer key, so no standing discount can be minted.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Single quote authority exists | repo-wide scan | source-verified | absent — H-1 |
| 800 bps / 365-day loan | credit.ts:70-75,187-204,647 | source-verified | stale — M-2 |
| Standing cannot mint discount | reputation.ts#COUNTERPARTY; negotiation.ts#counterpartyKind | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | partial |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

H-1, M-2

## Stage verdict

Pricing pieces are caller-proof but fragmented and the advertised loan product does not exist.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
