# Stage 1: Identity, service ID and discovery

Checks the published advice source row and that no alias collapses dealer into analyst/weather.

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
| Exact source symbols | `info-network.ts#PUBLISHED_ADVICE_SOURCES#adviceSource`; `tools/registry/info-advice.ts#infoAdviceToolEntries`; `reputation.ts#COUNTERPARTY` |

## Stage-specific reality

`PUBLISHED_ADVICE_SOURCES` contains exactly one `equipment_dealer` row with kind 'dealer', accuracy 0.65, bias 0.20, costCents 0, lagDays 0, ownerHours 0.25, sellsRecommendation true (`info-network.ts:105-112`). `get_advice` is registered once in `infoAdviceToolEntries` (`info-advice.ts:205`); `market_analyst` and weather sources are separate ids. The 800 bps/365-day loan claim is not part of the source row (H-2 in pricing).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Source row matches 0.65/0.20/0/0/0.25 + conflict | info-network.ts:105-112 | source-verified | full |
| get_advice exposes one source per id | info-advice.ts:205-239 | source-verified | full |
| No alias to analyst/weather | PUBLISHED_ADVICE_SOURCES ids | source-verified | full |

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

H-2

## Stage verdict

Identity and conflict are discoverable before acting.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
