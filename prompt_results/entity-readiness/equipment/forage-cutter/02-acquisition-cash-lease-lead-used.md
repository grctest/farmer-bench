# Stage 2: Acquisition — cash, lease, lead time and used condition

**Stage verdict: Fully functional.** Evidence classes: **source-verified**, **committed-artifact**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine` (order 44), `cancel_machine_order` (44.5), `lease_machine` (68), `sell_machine` (45) in `machineryToolEntries`; `recommendationId` admitted by `fallbackArgKeysFor` (COMMON-06 resolved). |
| Reachable | PASS | Phase `M/A/E`; cash/certification gates are explicit; catalog price and lead are read from state/catalog, never caller. |
| Executed | PASS | Handlers post a balanced ledger pair, then call `buyMachine`/`sellMachine` with `cashAlreadyPosted: true`. |
| Effective | PASS | One unique machine id from `nextMachineId`; 7-day lead stamped as `availableYearIndex`/`availableDay`; used unit stamped condition 58 / 2,000 h with recomputed resale. |
| Observable and recoverable | PASS | `LEAD_TIME_EXCEEDS_HORIZON`, `LEAD_TIME_AFTER_PLANTING_WINDOW`, `INSUFFICIENT_CASH`, `USED_UNAVAILABLE`, `TIER_NOT_QUALIFIED`, `DUPLICATE_MACHINE/EQUIPMENT`, `UNKNOWN_ID`, `STALE_ADVICE` codes with enabling tools. |
| Settled and durable | PASS | `postLedgerEntry` debits `equipment`/credits `cash` once; `recordPurchaseBasis` stamps tax basis; dispatcher post-invoke `assertStateInvariants` (line 1620). |
| Repeatable and economical | NOT VERIFIED | Idempotent replay marker is source-wired; no fixed-seed run executed. |

## Complete trace

- **Public tool/action & schema:** `buy_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, line 831). Generated provider schema from `DEALER_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, lines 1365–1375) admits `options`/`optionIds`/`option_ids`/`recommendationId`/`used`; alias `recommendation_id → recommendationId` is in `TOOL_ARG_ALIASES` (registry-types.ts line 313).
- **Registration / availability:** spread into `TOOL_REGISTRY` at registry.ts line 189; one frozen name index; phase `M/A/E`; `machineTierAllowedFor` (equipment-acquisition.ts line 33) is the only qualification gate (T1 needs none).
- **Handler (buy):** resolves `equipment` from catalog (line 840), rejects unknown tier/catalog, picks `used` price (line 869), `costCents = usedPrice or purchase_price_cents + options` (line 890), `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (line 893 = 7 for the cutter). Late-order refusals at lines 894–901 (`latePlantingWindowVerdict`) and 970–985 (`LEAD_TIME_EXCEEDS_HORIZON`). Id is issued from `nextMachineId(state)` (line 906); caller id echoed in `ignoredArgs`. Machine stamp lines 1165–1248: `condition: used ? USED_MACHINE_CONDITION(58) : 100`, `engineHours: used ? 2000 : 0`, `fullConditionValueCents = used ? purchase_price_cents : costCents`, `resaleValueCents = used ? realisticResaleValueCents(...) : costCents`, lead stamps. Ledger post at 1250–1267 then `buyMachine(..., {cashAlreadyPosted:true})` at 1268.
- **Engine mutation:** `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (line 48) appends the machine and records purchase basis; `sellMachine` (line 78) filters it out. `leaseMachineCostCents` (line 102) returns `monthlyLeaseCents * months`; the lease handler (machinery.ts line 1742) prices both the month-1 debit and the 11 scheduled payments from it.
- **Scheduler / Night caller:** `applyDeliveryNotices` (`machinery-system.ts` line 2233) emits a once-keyed `MACHINE_DELIVERED` notice from `machineDelivered`; binding remains gated by `machineAvailableOrdinal` (machinery.ts line 699).
- **Persisted state / invariants:** machine lives in `state.machinery.machines`; `assertStateInvariants` from dispatcher post-invoke; `recordPurchaseBasis` (tax.ts) stamps basis.
- **Observation / alert:** `delivered`, `queuePosition`, `leadTimeDays` returned in buy result; `MACHINE_DELIVERED` notice; enabling tools `buy_machine`/`borrow_operating_line`.
- **Ledger / NAV settlement:** `postLedgerEntry` `equipment` debit / `cash` credit (balanced); scoring sums `machine.resaleValueCents` (`scoring.ts` line 780).

## Entity-specific checks

- **Cash price 1,200,000¢ debited once:** `costCents` from `purchase_price_cents`, single balanced posting, `cashAlreadyPosted` prevents a second cash mutation.
- **7-day lead:** `equipmentLeadTimeDays` returns catalog `lead_time_days` = 7 for a new cutter; `used` bypasses it (immediate) by design. An order arriving after day 365 is refused with `LEAD_TIME_EXCEEDS_HORIZON`; an order arriving after the crop's final planting day is refused with `LEAD_TIME_AFTER_PLANTING_WINDOW`.
- **Unique asset:** `nextMachineId` from the persisted issued-id set; `DUPLICATE_MACHINE` and `DUPLICATE_EQUIPMENT` guards.
- **Used probe (condition 58 / 2,000 h):** lower price (630,000 < 1,200,000); work-rate factor at 58 = `0.8 + (18/30)*0.1 = 0.86` (`machineWorkRateFactor`); breakdown hazard `0.01 + 0.15*0.42*min(1,hours/10)` > a new unit's (`breakdownHazard`). Source-verified arithmetic only.
- **FG-USED-NAV resolved:** buy now stamps `resaleValueCents` with `realisticResaleValueCents` at the same basis NAV and `machineSaleQuoteCents` use, so a used unit does not drop in NAV after minting; the residual haircut is intentional and documented (see verification.md).

## Findings

None at this stage. Back to the [pack index](README.md).
