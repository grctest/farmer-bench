# Stage 8: Cancellation, penalties and failure modes

Checks failed purchases and returns have defined outcomes and cannot mint cash or a machine.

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
| Exact source symbols | `tools/registry/machinery.ts#buy_machine#machine-auction`; `machinery.ts#AUCTION_RELIST_COST_CENTS#withRecomputedResale`; `tool-codes.ts` |

## Stage-specific reality

No dealer-order cancel tool exists; `buy_machine` rejects before posting on insufficient cash, unknown equipment, duplicate financing and loan-limit breach (`machinery.ts:1090-1160`). Auction `reserve_not_met` posts the 7,500c relist fee at settlement and `relist_machine_auction` only reopens the listing (`lat.md/tool-catalog.md#Machinery and labor`). Repair quotes derive from `fullConditionValueCents`, so a low-condition machine cannot compound NAV. No path delivers a machine without the purchase/loan posting.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Specific rejection codes before posting | machinery.ts:1090-1160 | source-verified | full |
| Auction/relist fees charged exactly | machinery.ts:1435; machinery-auction.ts | source-verified | full |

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

none recorded for this stage

## Stage verdict

Failure paths are non-destructive and caller-proof.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
