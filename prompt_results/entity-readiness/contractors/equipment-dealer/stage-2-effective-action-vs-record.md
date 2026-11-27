# Stage 2: What it actually does vs what it only records

Checks that advice produces a usable recommendation and quote consumed by a purchase.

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
| Exact source symbols | `equipment-advice.ts#dealerEquipmentRecommendation`; `info-advice.ts#get_advice`; `tools/registry/machinery.ts#buy_machine#recommendationId`; `engine/quote.ts` (absent) |

## Stage-specific reality

`dealerEquipmentRecommendation` (`equipment-advice.ts:31-70`) returns a catalog machine id, new/used class and confidence; `get_advice` persists it on an `AdviceRead` (`info-advice.ts:455-510`); `buy_machine` resolves `recommendationId` against those reads, checks freshness and requires the recommendation to match the machine and new/used class (`machinery.ts:1029-1075`). Quality = accuracy*fidelity*(1-bias) shapes the index into the sorted stock. No single `equipmentDealerQuote` authority exists (H-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Recommendation persisted and consumed | equipment-advice.ts:31-70; machinery.ts:1029-1075 | source-verified | full |
| Single quote authority exists | repo-wide scan: no src/farmbench/engine/quote.ts | source-verified | absent — H-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

H-1

## Stage verdict

Advice is actionable; the unified quote module the prompt requires is missing.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
