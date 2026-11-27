# Stage 2 — What a `hauling` hire actually does versus what it only records

**Stage verdict: Partially functional.** No caller moves grain on a hauling booking: `contractorBookingFieldEffect` returns state unchanged for `hauling`, and the immediate path applies no harvest/till effect and no inventory/receivable posting. However, the recorded-only nature is never disclosed to the agent, so an agent can believe grain moved (CH-04), and the immediate path still charges owned-machine wear and fuel (CH-14, folded into CH-04's fix note). Evidence labels: **source-verified** for all source rows; **committed-artifact** for the design-intent row; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| A booked `hauling` window produces no field effect | Effective | `coop-system.ts#contractorBookingFieldEffect` :320–399 — only `spraying` :333–363, `plant`/`drill` :364–388, `till`/`tiling` :389–397 have effects; `return state` :398 for `hauling` | source-verified | Pass |
| Immediate `hauling` hire produces no crop field effect | Effective | `machinery.ts` `opMap` `hauling:'haul'` :1227; harvest branch :1239–1280 and till branch :1283–1309 never match `haul`; `effectNote='recorded'` :1238 | source-verified | Pass |
| No bin stock, inventory, receivable or field state mutation on hire | Effective | `machinery.ts:1160–1190` (booking) and `:1391–1424` (immediate) touch only `scheduled`, `ledger`, `finance.cashCents`, `workOrders`, `machinery`, `reputation` | source-verified | Pass |
| No hidden caller silently moves grain on a haul booking | Effective | Only consumers of `contractor_booking` are `coop-system.ts#settleDueContractorBookings` :402–515, `observe-views.ts:2372–2384`, `labour-system.ts#runNightDomainPasses` :606–611 and registry handlers; no `applyHaulWorkOrder`/bin path among them | source-verified | Pass |
| Agent is told the recorded-only nature and the next delivery enabling tool | Observable | `hire_contractor` description :892–893 lists "real field effect for harvest/spray/till" but never says hauling only records cost; `CONTRACTOR_BOOKING_SETTLED` notice `coop-system.ts:501–511` only reports cost; `profit-opportunities.ts#custom_capacity` :296–301 says "for field work" | source-verified | **Fail (CH-04)** |
| Immediate hire still wears an owned machine and posts fuel expense | Effective | `machinery.ts:1330–1368` (`applyMachineWear`, `postLedgerEntry` `fuel`) | source-verified | Fail (partial, CH-04 note) |
| Design intent: several custom-hire services record only | Intent | `lat.md/plan-prompts.md#Contractors and experts` :33–35 | committed-artifact | Context |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `hire_contractor`, action `hire_contractor`, phase `M/A/E`, schema keys include `service`, `fieldId`, `acres`, `bookOnly`, `startDay`, `rateCentsPerAcre` (`input-schema-fallbacks.json#hire_contractor`); `cancel_contractor_booking` action `cancel_booking` :1431–1436 |
| Registration / availability predicate | `machinery.ts:885–890`; `registry.ts#availableToolsForState` :510–512; `dispatcher.ts` external-labour gate :966–979 |
| Handler | `machinery.ts#invoke` :894–1424. Future-window branch :1016–1191 adds a `contractor_booking` scheduled item only. Immediate branch :1192–1424 posts the expense and a `complete` work order with `machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'` :1370–1390 |
| Engine mutation | `state.scheduled + bookingItem` :1160–1164; no `bins`, `inventoryLot`, `receivables` or `field` object written anywhere in the hauling path |
| Scheduler/Night caller | `labor-system.ts#runNightDomainPasses` :606–611 → `coop-system.ts#settleDueContractorBookings` :402–515 → `contractorBookingFieldEffect` :479 (no-op for hauling) → ledger debit/credit :480–492 |
| Persisted state + invariants | `contractor_booking` item fields :1149–1159: `id`, `dueDay`, `dueYearIndex`, `amountCents`, `productId: service`, `quantity: crewDays`, `unit:'crew-days'`, `supplierId: fieldId`. No `acres`, no `weekIndex`, no recorded-only flag persisted (CH-13). Invariants: `assertStateInvariants` ledger-cash equality `state/invariants.ts:699–700`, scheduled id uniqueness `:831`, dueDay bounds `:942` |
| Observation / alert | `observe-views.ts#contractor` :2372–2384 (id, dueDay, amountCents only); `CONTRACTOR_BOOKING_SETTLED`/`DEFERRED`/`EXPIRED` notices :417–511 — none names the real delivery path |
| Ledger / NAV settlement | Immediate: `postLedgerEntry` `contractor_expense` debit / `cash` credit `machinery.ts:1317–1329`; future: `coop-system.ts:480–492`; NAV reads cash `scoring.ts:508` but pending scheduled cost is not a liability (CH-07) |
| Evidence class | source-verified (source rows); committed-artifact (design intent) |

**Conclusion.** The absence of a field effect is genuinely implemented. The transparency requirement fails: no tool, observation, notice or opportunity tells the agent that a `hauling` hire posts cost and crew-days but moves no grain, nor that `scheduleHaul`/`haul_load` is the real delivery path. See CH-04 and CH-13.
