# Stage 2 — Acquisition: cash, lease, lead time and used condition

Verdict: **Partially functional**. Cash purchase, 7-day lead, used condition and lease scheduling all mutate real state and post through the ledger. A late order is silently deferred to the next crop year rather than rejected with a specific reason (FC-07).

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `buy_machine`, `lease_machine`, `sell_machine` registered once in `machineryToolEntries` |
| Reachable | Pass | Phase `M/A/E`; cash and catalog checks in handler; no hidden prerequisite |
| Executed | Pass | `applyEffects` posts cash leg, then `buyMachine(..., {cashAlreadyPosted:true})` adds asset |
| Effective | Pass | Used 58/2000 h lowers price and rate and raises hazard; lease charges 27,000¢ and schedules 11 more |
| Observable + recoverable | Pass | `delivered`, `availableDay`, `queuePosition`, `leadTimeDays` returned; `MACHINE_DELIVERED` notice at arrival |
| Settled + durable | Pass | Balanced equipment/cash posting; `assertLedgerBalanced` and cash invariant on next tick |
| Repeatable + economical | Partial | Second purchase needs a fresh `machineId`; late-order path has no explicit refusal |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Buy debits 1,200,000¢ once | `registry/machinery.ts:352-355,463-483` | `costCents=purchase_price_cents+options`; `post` debits `equipment`, credits `cash`; `buyMachine` with `cashAlreadyPosted:true` avoids a second cash debit | source-verified |
| Unique asset record | `registry/machinery.ts:83-90,356-363`; `equipment-acquisition.ts:29-43` | `nextMachineId` from issued IDs, `DUPLICATE_MACHINE` guard, `recordPurchaseBasis` | source-verified |
| 7-day lead applied | `registry/machinery.ts:355,425-429`; `machinery.ts:348-365` (`equipmentLeadTimeDays`) | `availableOrdinal = dayOrdinal(now)+7`; `availableYearIndex/availableDay` stamped | source-verified |
| Used 58 / 2000 h | `registry/machinery.ts:333-335,434-445`; `machinery.ts:335` (`USED_MACHINE_CONDITION=58`) | `used:true` → 630,000¢, condition 58, engineHours 2000, `leadTimeDays=0` | source-verified |
| Used lowers rate, raises hazard | `machinery.ts:214-221,201-211` | `machineWorkRateFactor(58)=0.86` vs 1 at ≥70; `breakdownHazard(58,10)=0.073` vs 0.01 new | source-verified (arithmetic) |
| Lease 27,000¢ through ledger | `registry/machinery.ts:705-758,763-779`; `equipment-acquisition.ts:71-76` | month 1 `rent`/`cash` posting; months 2–12 scheduled; `leaseMachineCostCents` reported as `totalLeaseCents` only | source-verified |
| Balance / invariants | `ledger.ts#postLedgerEntry`, `effects.ts#applyEffects`, `invariants.ts#assertStateInvariants` | cash recomputed from ledger; balanced posting required; `assertLedgerBalanced` at state check | source-verified |
| Late order handling | `registry/machinery.ts:425-429` | no `LATE_ORDER` rejection; an order after day 358 delivers in year 1 | source-verified |
| Arrival observable | `machinery-system.ts:843-860,310-314` | Night `MACHINE_DELIVERED` notice keyed on available ordinal | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `buy_machine` args: `equipmentId` (string, resolved in catalog), optional `machineId`, `used` (boolean), `financed` (boolean), `options`/`optionIds`/`option_ids` (1–8 ids). `lease_machine` args: `equipmentId`, optional `machineId`, `options`. These keys are accepted through generated schemas with `additionalProperties:true` (`registry.ts:392-402`, `input-schema-fallbacks.ts:774`); FC-14 notes they are not declared.
2. **Registration/availability.** `machineryToolEntries` orders 44 (`buy_machine`) and 68 (`lease_machine`); phase `M/A/E`; no `available` predicate, so `availableToolsForState` admits them whenever cash/catalog allow (`registry.ts:498-517`).
3. **Handler.** `invokeTool` (`dispatcher.ts:798-879`) → `validateToolArgs` (`:1169`) → `normalizeToolArgKeys` (`:1387`) → buy/lease handler (`registry/machinery.ts:315-505`, `689-838`).
4. **Engine mutation.** Buy: `applyEffects` post + `buyMachine` (`equipment-acquisition.ts:17-44`) + `withCovenantCapex`. Lease: `applyEffects` post + `scheduled` lease payments + machine append with `availableYearIndex/availableDay`.
5. **Scheduler/Night caller.** `applyDeliveryNotices` (`machinery-system.ts:843-860`) fires Night notice; `machineDelivered` (`machinery.ts:390-398`) gates activation in `machineCapabilityVerdict` (`scheduler/machine-capability.ts:93-104`).
6. **Persisted state + invariants.** `MachineState`: `machineId`, `equipmentId`, `purchaseCostCents`, `fullConditionValueCents`, `resaleValueCents`, `condition`, `engineHours`, `lastServiceEngineHours`, lead fields. `assertStateInvariants` checks ledger/cash and unique bound machines (`invariants.ts:26,842`).
7. **Observation/alert.** Handler returns `delivered`, `queuePosition`, `leadTimeDays`, `used`; `get_machinery_status` returns full record (stage 1); `MACHINE_DELIVERED` notice.
8. **Ledger/NAV settlement.** Buy posts `equipment` debit / `cash` credit (and optional term loan via `issueTermLoan`); lease posts `rent` debit / `cash` credit and schedules 11 payables. NAV counts `resaleValueCents` (`scoring.ts:461-464`) and debt counts `termLoans` (`scoring.ts:501-505`).
9. **Evidence class.** All **source-verified** from current `src/`; catalog prices are also **committed-artifact**. No runtime probe.

## Findings

- **FC-07 (Medium):** late acquisition orders are not rejected; they silently cross the year boundary with no `LATE_ORDER` code or enabling tool.
- **FC-14 (Low):** `used`, `options`, `financed` are handler-only keys not declared in the exported schema.
- Used-condition consequences are real but only observable through `get_machinery_status`; no dedicated "used" alert exists (informational, not a gate failure).
