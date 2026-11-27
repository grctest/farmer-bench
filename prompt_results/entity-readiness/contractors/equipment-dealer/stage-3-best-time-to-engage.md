# Stage 3: Best time to engage

Checks that lead time is visible and 0-day advice freshness is enforced.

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
| Exact source symbols | `info-advice.ts#get_advice`; `machinery.ts#equipmentLeadTimeDays#FALLBACK_LEAD_TIME_DAYS`; `tools/registry/machinery.ts:1322-1324` |

## Stage-specific reality

`get_advice` reports the source's lagDays = 0 and a freshness expiry (`ADVICE_FRESHNESS_DAYS`); `buy_machine` refuses a stale recommendation with `STALE_ADVICE` (`machinery.ts:1043-1057`). `equipmentLeadTimeDays` returns catalog `lead_time_days` or tier fallbacks T2=14, T3=28, specialist=28 (`machinery.ts:517-540`), and `buy_machine` reports `leadTimeDays`, `deliveryDay`, `delivered` and `queuePosition` (`:1322-1324`). No runtime season was made to align delivery with a work window.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Lead time reported before purchase | machinery.ts:517-540; machinery.ts:1322-1324 | source-verified | full |
| Freshness enforced | machinery.ts:1043-1057 | source-verified | full |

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

Best practice is visible; economic timing is not runtime-proven.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
