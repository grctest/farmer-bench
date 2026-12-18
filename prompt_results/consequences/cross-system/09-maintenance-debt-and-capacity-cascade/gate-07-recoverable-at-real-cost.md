# Gate 07 - Recoverable at real cost

**Gate goal:** service, repair, parts and replacement are reachable, bounded and charged once; repair does not erase wear history or restore full value free.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `repair_machine` (dealer/yard, `express`), `schedule_maintenance`, `manage_shop order/open/complete`, `buy_machine`, `lease_machine`, `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`, `calibrate_equipment`, `refuel` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; phase-only; `hire_contractor` external-labor gated |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts:92-495`; `src/farmbench/tools/registry/machinery.ts:1618-1673`; `src/farmbench/tools/registry/shop.ts:59-101` |
| Engine mutation | `src/farmbench/engine/machinery.ts#repairMachine` (`:466-475`), `#machineRepairQuote` (`:1129-1172`), `#repairQuoteCents` (`:1042-1054`), `#dealerRepairQuoteCents` (`:1062-1072`); `src/farmbench/engine/shop.ts#openRepairJob` (`:308-423`), `#completeRepairJob` (`:426-466`); `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`:2680-2802`) |
| Scheduler / Night caller | `runScheduledMaintenance` at Night (`machinery-system.ts:672-674`); `completeReadyRepairs` (`:1049-1122`) returns downtime-elapsed machines to service and resumes persisted order ids |
| Persisted state | `condition`, `resaleValueCents`, `outOfService`, `readyTick`, `lastServiceEngineHours`, `odometerKm`, `lastRepairKey`, `lastRepairTick`, `repairResumeWorkOrderIds`, shop `jobs[].complete`, `parts[].quantity` |
| Observation / alert | `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`, `REPAIR_COMPLETED` notices; `shop:ready`/`shop:due` alerts; repair tool data publishes `chargedQuoteCents`, `publishedQuoteCents`, `valueGainCents`, `netNavCents`, `downtimeDays`, `vendor` (`machinery-repair.ts:464-495`) |
| Recovery action | Repair/service/buy/lease above |
| Buyer / disposal gate | No recovery action releases a lien; sale gates apply separately (gate 08) |
| Ledger / NAV settlement | `repair_machine` posts `repairs` debit = `partsCents + labourCents`, `cash` credit = labour, `inventory` credit = parts (`machinery-repair.ts:415-441`); `runScheduledMaintenance` posts `repairs`/`cash` (`machinery-system.ts:2763-2780`); `openRepairJob` posts `repairs`/`cash` (`shop.ts:157-176`, `:389`); each once-keyed or one-shot |
| Exact source symbol | `src/farmbench/engine/machinery.ts#machineRepairQuote`; `src/farmbench/engine/ledger.ts#repairLedgerOnceKey` (`:301-306`); `src/farmbench/engine/shop.ts#completeRepairJob` |
| Evidence class | source-verified |

## Cost / gain reconciliation (source-verified)

| Path | Charge | Condition gain | Clock/history |
|---|---|---|---|
| `repair_machine` dealer | `repairQuoteCents(resaleValueAtCondition(machine, condition), gain, express)`; express x1.5 | `min(100, condition+gain) - condition` | Engine hours, odometer, `lastServiceEngineHours` unchanged; resale recomputed from stable full-condition basis |
| `repair_machine` yard | Half the dealer labour quote + stocked part value; requires a hand (skill >= 0.5, not fatigued/injured) | Same bounded gain | Same |
| `schedule_maintenance` | `max(dealerQuote(100-condition), NAV uplift of the heal)` (`machinery.ts:253-262`), so the heal cannot mint NAV | To 100 | Resets `lastServiceEngineHours` and odometer; keeps engine hours |
| `manage_shop open` | `repairQuoteCents(fullConditionValue, gain<=20, express)` debited at open; a part is consumed | Up to 20 at `complete` | A `service` job resets the service clocks at completion |
| Replacement | `buy_machine`/`lease_machine` pay catalog price/lease; a sold old unit settles through `#machineSaleQuoteCents`/`#auctionSettlement` | n/a | Old asset leaves the fleet; its hours history is not transferred |
| Replacement **cover** | `#bookCustomHireReplacement` is the only booking writer - and has **no caller** | n/a | Not reachable |

Once-only evidence: `repair_machine` checks `hasLedgerOnceKey(state.ledger, settlementKey)` before any write and posts through `postOnceKeyedLedgerEntry` (`machinery-repair.ts:322-334`, `:415-448`); the settlement key is `repair:<machineId>:<workshopJobId>:<condition>:<gain>`, with `workshopJobId` containing the tick. A same-tick repeat is refused by `REPAIR_ALREADY_PENDING` while `readyTick > ticks` (`:128-137`), and by the once-key otherwise. `completeRepairJob` refuses an already complete job with `ALREADY_CONTAINED` (`shop.ts:435`). `runScheduledMaintenance` clears `maintenanceScheduled` in the same write (`machinery-system.ts:2761`).

No free restore was found: a full-condition machine is refused `MACHINE_AT_FULL_CONDITION` (`machinery-repair.ts:118-124`), an out-of-service full-condition unit is charged a minimum 1-cent visit, and repair never resets `lastServiceEngineHours`, so it cannot clear the service gate for free.

## Defect

`src/farmbench/engine/shop.ts#completeRepairJob` (`:426-466`) unconditionally writes `outOfService: false, readyTick: 0` for the job's machine. It does not check that the machine's current `workshopJobId` is this job or that the current downtime has not been superseded. A shop job opened on day 1 can be completed after the machine has auto-returned to service (`completeReadyRepairs`) and then broken down again (or caught fire): completing the old job erases the newer `outOfService`/`readyTick` owner and applies a 20-point heal on top. That is a paid-once action that erases a later loss, not a free restore of the old one.

## Verdict

**PASS with one defect.** Service, repair, parts and replacement are reachable and priced from persisted condition; gains are bounded and charges are once-keyed; wear history (engine hours, age, service clocks) is preserved. `completeRepairJob` can, however, clear a newer downtime owner, and the advertised replacement-cover path is not bookable.
