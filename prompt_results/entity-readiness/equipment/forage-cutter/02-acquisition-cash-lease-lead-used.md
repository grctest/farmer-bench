# Acquisition: cash, lease, lead time and used condition.

## Scope

Verify `buyMachine` debits 1200000¢ once, applies the seven-day lead and records a unique asset. Check `leaseMachineCostCents` charges 27000¢ through the ledger for the same lead rather than instant free capacity. Probe used condition 58 with 2000 h: it must lower price, lower `machineWorkRateFactor` and raise `breakdownHazard`. Confirm `postLedgerEntry` and `assertStateInvariants` balance cash, asset and liability, and that an order too late for the lead is rejected with a specific reason.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** Cash purchase, 12-month lease, the 7-day lead, unique ID issuance, used condition 58 / 2000 h, and the late-lead refusal are all wired with ledger settlement and invariant checks.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cash price debited once | `src/farmbench/tools/registry/machinery.ts` `buy_machine` → `applyEffects` (`equipment` debit / `cash` credit) then `src/farmbench/engine/equipment-acquisition.ts#buyMachine({cashAlreadyPosted:true})` | source-verified | One posting, `finance.cashCents` recomputed by `applyEffects`; `buyMachine` re-checks cash when not pre-posted |
| Seven-day lead applied | `buy_machine`: `leadTimeDays = equipmentLeadTimeDays(equipment)` (7 from catalog); stamps `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` via `dayOrdinal` | source-verified | `machineDelivered` blocks binding until ordinal reached |
| Lead too late for the year refused | `buy_machine` / `lease_machine`: `LEAD_TIME_EXCEEDS_HORIZON`; `latePlantingWindowVerdict` → `LEAD_TIME_AFTER_PLANTING_WINDOW` | source-verified | Specific code + enabling tool |
| Unique asset ID | `nextMachineId`, `DUPLICATE_MACHINE`, `duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT` | source-verified | Caller `machineId` ignored and disclosed in `ignoredArgs` |
| Idempotent buy | `equipmentOrderKey` + `programsState.applications` marker; replay returns stored machine with `idempotentReplay: true` | source-verified | Repeated identical purchase does not double-debit |
| Lease charges the published figure | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` (monthly × months); `lease_machine` posts month 1 (`rent` debit / `cash` credit), schedules months 2-12, stamps lease expiry | source-verified | 27000¢/month; total 12 months; `leased:true`, `resaleValueCents:0` |
| Lease observes lead | `lease_machine`: `leaseLeadDays = equipmentLeadTimeDays(equipment)`, same horizon refusal | source-verified | Not instant free capacity |
| Used listing | `buy_machine` `used:true` → `USED_MACHINE_CONDITION` (58), `USED_MACHINE_ENGINE_HOURS` (2000), `used_price_cents` 630000, lead 0 | source-verified | Lower price, immediate delivery |
| Used lowers work rate and raises hazard | `src/farmbench/engine/machinery.ts#machineWorkRateFactor(58)` = 0.86; `#breakdownHazard(machine,10)` with condition 58 = 0.073 vs 0.01 at 100 | source-verified (arithmetic) | Confirmed lower rate / higher hazard |
| Ledger/cash balance and invariants | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `applyEffects`; `assertStateInvariants` on post-invoke state in `src/farmbench/runner/dispatcher.ts` (line ~1660) | source-verified | Balanced 2-leg postings |
| Used resale basis not inflated | `fullConditionBasisCents = equipment.purchase_price_cents`; `resaleValueCents = realisticResaleValueCents({...condition 58, hours 2000, fullConditionValueCents})` | source-verified | Sale quote applies condition, wear and 25% haircut |

## Full trace

- Public tool/action: `buy_machine` (`domain: machinery`, `action: buy`, `phase: M/A/E`); `lease_machine` (`action: lease`); schema from `fallbackInputSchema` + `withRequiredArgs` (admits `equipmentId/equipment_id`, `used`, `financed`, `options`, `recommendationId` via `fallbackArgKeysFor`).
- Registration: `machineryToolEntries` → `TOOL_REGISTRY`.
- Availability: `availableToolsForState`; `machineTierAllowedFor` passes for T1 unconditionally; `equipmentOwnerHoursToday + 0.25 <= 16`.
- Handler: `buy_machine` validates catalog/tier/options, computes cost/lead, checks `LEAD_TIME_EXCEEDS_HORIZON`, enforces financing or cash, builds `machine` with condition/hours/calibration/fuel stamps, posts and calls `buyMachine`.
- Engine mutation: `state.machinery.machines` append; `state.ledger`; `state.finance.cashCents`; `tax` basis via `recordPurchaseBasis`.
- Scheduler/Night caller: `applyDeliveryNotices` (Night) exposes deliveries; `machineCapabilityVerdict` refuses undelivered (`MACHINE_NOT_DELIVERED`) until `machineDelivered`.
- Persisted state/invariants: `assertStateInvariants` machine-id uniqueness, resale/purchase basis finite, ledger balance.
- Observation/alert: `MACHINE_DELIVERED` alert (observe-alerts) → `get_machinery_status`.
- Ledger/NAV: `equipment` asset debit = purchase price; NAV recomputed from `resaleValueCents`.
- Second cycle: `cancel_machine_order` cancels undelivered orders; resale frees the `equipmentId` so a later purchase is allowed.

## Notes

- Prompt says "`buyMachine` debits 1200000¢ once"; in the current tool the cash debit is posted by the `buy_machine` handler via `applyEffects` and the *asset* side by `buyMachine` (`cashAlreadyPosted`). Net effect is one balanced posting.
- Lease carries no equity and `realisticResaleValueCents` returns 0 for `leased`, matching "no buyout".
