# Stage 2 — Acquisition: cash, lease and used condition

**Stage verdict: Partially functional** (mechanics source-wired; one open economic finding)
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used**. Source-only arithmetic from current code. A nominal persona (buy or lease the roller from zero yard inventory, opening cash from the scenario) is assumed but no seed was executed.

## Requirement
`buyMachine` debits 700000 c once, timestamps/places the asset, refuses second purchase; `leaseMachineCostCents` returns a live 15750 c obligation reaching the ledger, with lease expiry; used condition 58/2000 h yields lower price, lower work rate, higher `breakdownHazard`; invariants balance.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Cash debit once | Pass | `buy_machine` handler (`machinery.ts:1146-1156,1250-1270`), `equipment-acquisition.ts#buyMachine` | Handler checks `costCents > cash` → `INSUFFICIENT_CASH`, posts one `equipment debit / cash credit` via `applyEffects`, calls `buyMachine(..., {cashAlreadyPosted:true})` so no second cash mutation. |
| Yard inventory + duplicate guard | Pass | `buyMachine` (line 60-74), `#duplicateEquipmentAcquisition` (line 593-600) | Machine appended to `state.machinery.machines`; a second buy of the same `equipmentId` returns `DUPLICATE_EQUIPMENT` with `enablingTool: 'sell_machine'`. Caller-supplied `machineId` is ignored (`ignoredArgs`). |
| Timestamps ownership | Partial | `buy_machine` handler (line 1157-1249) | `leadTimeDays`/`orderedDay`/`availableDay` stamped when lead > 0; for the 0-day roller no `acquisitionYearIndex`/`acquisitionDay` is stamped (only `bulk_tank` gets those). Machine age for resale falls back to the engine-hours proxy. Not a loop blocker. |
| Lease obligation live | Pass | `equipment-acquisition.ts#leaseMachineCostCents` (line 102-107), `lease_machine` handler (machinery.ts:1742-1852,1869,1923) | `15750 × 1` posted month 1 (`rent debit / cash credit`); months 2-12 scheduled at 30-day intervals as `lease_payment`; `totalLeaseCents = 15750 × 12 = 189000`. |
| Lease not free permanent | Pass | `machine-capability.ts#machineCapabilityVerdict` (line 151-172), `machinery-system.ts#repossessExpiredLeases` (called at machinery-system.ts:679) | Lease-expired machines are refused with `MACHINE_NOT_DELIVERED`/`lease_expired` and removed at Night; leased resale value is 0. |
| Used condition/hours/rate/hazard | Pass | `machinery.ts#USED_MACHINE_CONDITION=58` (line 654), `#machineWorkRateFactor` (375-382), `#breakdownHazard` (301-311) | Used buy stamps condition 58, engineHours 2000, `lastServiceEngineHours` 2000. `machineWorkRateFactor(58)=0.86` vs new 1.0; `breakdownHazard(58,2000)=0.073` vs new `0.01`. Price 367500 < 700000. |
| Invariants balanced | Pass | `equipment-acquisition.ts#buyMachine`, `engine/state/invariants.ts#assertStateInvariants`, dispatcher (line 1620) | Post-invoke state is checked; one debit/credit pair + one asset append. |
| Economic NAV at acquisition | **Open finding** | `machinery.ts#realisticResaleValueCents` (580-595), `#resaleValueAtCondition` (506-518), `transaction-friction.ts#appraisalResaleCents` (122-137), `USED_MACHINE_SALE_HAIRCUT_PCT=0.25`, `USED_MACHINE_CONDITION=58` | Source arithmetic: basis = 700000; appraisal = 700000×0.58 = 406000; wear = min(0.6,2000/5000)=0.4; age = floor(2000/1000)=2 → aging 0.1; after-wear = 406000×0.5 = 203000; ×0.75 haircut = **152250 c NAV** against a 367500 c payment (~59% instant loss). |

## Complete trace
- **Public tool/action + schema:** `buy_machine` (domain machinery, phase M/A/E), `lease_machine` (phase M/A/E); `recommendationId` admitted via `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` + `DEALER_HANDLER_ARG_KEYS.buy_machine` and normalized from snake_case.
- **Registration / availability predicate:** `machineryToolEntries` → `TOOL_REGISTRY`; `availableToolsForState` phase/domain gates; tier gate `machineTierAllowedFor` (roller is T1 → always allowed).
- **Handler:** buy resolves catalog row from `context.catalog`, checks tier/used availability/options/lead time/lifting window/recommendation/owner hours/financing/cash, posts ledger, appends machine; lease posts month 1 and schedules 11 payments.
- **Engine mutation:** `buyMachine` appends asset and (unless already posted) debits cash; `sellMachine` is the inverse; `recordPurchaseBasis` stamps cost basis.
- **Scheduler/Night caller:** `repossessExpiredLeases` removes expired leased machines at Night; scheduled lease payments are in `state.scheduled`.
- **Persisted state / invariants:** `machinery.machines[]`, `finance.cashCents` recomputed from ledger, `ledger.postings` with once keys; dispatcher asserts invariants on post-invoke state.
- **Observation / alert:** `get_machinery_status` exposes `leased`, `leaseExpiryYearIndex/Day`, `dueInHours`, `condition`, `resaleValueCents` basis through status fields; `INSUFFICIENT_CASH` returns `enablingTool: 'borrow_operating_line'`, duplicate returns `enablingTool: 'sell_machine'`.
- **Ledger / NAV settlement:** `applyEffects` posts `equipment debit / cash credit` (buy) and `rent debit / cash credit` (lease); NAV counts `machine.resaleValueCents` (`scoring.ts:780-783`).
- **Exact source symbols:** `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `tools/registry/machinery.ts#duplicateEquipmentAcquisition`, `#machineryToolEntries` buy/lease handlers; `engine/machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`, `#machineWorkRateFactor`, `#breakdownHazard`; `engine/transaction-friction.ts#appraisalResaleCents`.

## Resolved since prior audit
- **Second-purchase double-count (historical):** resolved — `duplicateEquipmentAcquisition` returns `DUPLICATE_EQUIPMENT` before any write, so a second `buy_machine`/`lease_machine` cannot mint a second asset.
- **COMMON-06 (recommendationId absent from closed buy schema):** resolved — admitted and snake_case-normalized.
- **Used rate/hazard label (prompt probe):** confirmed live — used condition 58 with 2000 h really produces lower work rate and higher hazard, not merely a discount label.

## Findings
- **ROLL-USED-NAV (Medium, open)** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
