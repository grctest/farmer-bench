# Stage 7: Service quality and gates

Checks the 0.65/0.20 draw, factory options, calibration kits and conflict bias.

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
| Exact source symbols | `info-advice.ts:443-470`; `equipment-advice.ts#dealerEquipmentRecommendation`; `machinery.ts#resolveFactoryOptions#checkMachineConfigure`; `foundation-seams.ts#COMBINE_BOUNDS#SPRAYER_BOUNDS` |

## Stage-specific reality

`get_advice` computes `fidelityMultiplier` from sensors, subscriptions, `adviceQualityMultiplier(source.id)` and knowledge flags (`info-advice.ts:443-470`); `dealerEquipmentRecommendation` computes quality = accuracy*fidelity*(1-bias), then `preferredNew = bias > 0.15 && accuracy >= 0.6` — true for all dealer reads (0.20/0.65) — so the conflict always selects new stock (M-3). `buy_machine` applies `resolveFactoryOptions` and calibration-kit purchases through `machinery.ts#checkMachineConfigure`, and calibrated machines feed `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` through configure tools.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| 0.65/0.20 fidelity applied | info-advice.ts:443-470; equipment-advice.ts:47-70 | source-verified | full |
| Options and kits change machine state | machinery.ts#resolveFactoryOptions; machinery-configure.ts | source-verified | full |
| Conflict is a graded draw | equipment-advice.ts:47-49 | source-verified | coarse — M-3 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

M-3

## Stage verdict

Advice quality is real but the seller conflict is a fixed branch rather than a draw.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
