# Stage 3 — Capital timing

Persona action: time `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`,
`sell_land` and `order_input` into recorded purchase basis, prepaid-expense
accounting, depreciation and cash; verify asset identity/cost/basis persist once
and a rejected purchase leaves no residue.

Public tools: `buy_machine` (`M/A/E`), `sell_machine` (`M/A/E`),
`build_structure`/`sell_structure` (`M/A/E`), `buy_land`/`sell_land` (`M/A/E`),
`order_input` (`M/A/E`).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Single entries: `buy_machine` order 44 / `sell_machine` 45 (`machinery.ts:831, 1460`), `sell_structure` 46.6 (`structures.ts:191`), `buy_land`/`sell_land` (`leases.ts:770, 1044`), `order_input` 51 (`inputs.ts:158`). No duplicate registrations. **source-verified** |
| Reachable | PASS | Phase `M/A/E`; cash/capacity gates are inside handlers and return domain codes, not hidden availability; no `available`/`prerequisite` gate blocks these tools. **source-verified** |
| Executed | PASS (tools) / FAIL (basis parity) | `buy_machine` posts `Equipment purchase <equipmentId>` (`machinery.ts:1250–1267`) and calls `buyMachine` → `recordPurchaseBasis` under `machineId` (`equipment-acquisition.ts:48–75`). `buy_land` records `landBasisKey(parcel.id)` basis (`leases.ts:921–925`). `build_structure` posts `Build structure/…` but **no `Structure purchase` memo** (`infrastructure-assets.ts:592–605, 798–813, 859–875`) — see TAX-07. **source-verified** |
| Effective | FAIL (partial) | Machines and land produce recorded basis and feed `recordedPurchaseBasisCents` (`tax.ts:78–107`); structures do not. `order_input` books prepaid expenses through `input-market.ts` (`supplierOrderFill` etc., 448/927/1089), which `stateDerivedTaxPosition` caps at 50% of ordinary income via `prepaidInputCapCents`. **source-verified** — TAX-07 |
| Observable & recoverable | PARTIAL | Insufficient cash returns `INSUFFICIENT_CASH`/`INSUFFICIENT_FUNDS` with `enablingTool:'borrow_operating_line'` (`machinery.ts:1146–1155`; `finance-tax.ts:63–72`); rejected purchase returns original state (no basis/ledger residue) — verified in `buy_machine` (`machinery.ts:1146–1156`). Machine disposal basis-gap notice `BASIS_MISSING` is emitted (`tax.ts:1382–1389`). **source-verified** |
| Settled & durable | FAIL | A sold machine leaves its `tax_basis:<machineId>` in funds, and the Night `recordPurchaseBasesFromLedger` re-records a second basis under the catalog `equipmentId` after the machine is removed, so `recordedPurchaseBasisCents` counts both → inflated §179/MACRS basis (TAX-06). Structure disposals never find a recorded basis (TAX-07). **source-verified** |
| Repeatable & economical | NOT VERIFIABLE | No runtime season; double-basis and structure-gap effects are source-derived, not probed. **source-verified / not verifiable** |

## Complete trace

| Item | Detail | Evidence class |
|---|---|---|
| Public tool / action / schema | `buy_machine` reads `equipmentId`/`machineId`/`used`/`financed`/`optionIds`; `sell_machine` reads `machineId`; `sell_structure` reads `structureId` and echoes eight price/two transport keys as `ignoredArgs` (`structures.ts:245–248`); `buy_land`/`sell_land` read `parcelId` and ignore caller `salePriceCents`/`costBasisCents`; `order_input` reads product/quantity/delivery/refuge keys | source-verified |
| Registration / availability | orders 44/45/46.6/51 etc.; domains `machinery`, `operations`, `leases`, `inputs`; M/A/E; `availableToolsForState` has no domain gate for them | source-verified |
| Handler → engine mutation | `buy_machine`: `applyEffects` posts `Equipment purchase` debit `equipment`/credit `cash`, then `buyMachine(..., cashAlreadyPosted:true)` records basis. `buy_land`: `postLedgerEntry` debit `land`, credit cash/term_loan, `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)`. `build_structure`: `buildFixedStructure`/`buildGrainBinStructure`/`buildFlowerCoolerStructure` post `Build …` memos, no basis. `order_input`: catalog price via `supplierOrderFill`, prepaid via `input-market.ts` | source-verified |
| Scheduler / Night caller | `postTaxDepreciationNight` → `recordPurchaseBasesFromLedger` scans `Equipment purchase` and `Structure purchase` memos (`tax.ts:539–578`), called from `advanceFinancialLifecycles` (`financial-lifecycle.ts:394`), which runs first in the Night composer (`finance-system.ts:160` via `lifecycle-night.ts:34`). **source-verified** |
| Persisted state & invariants | `programsState.funds['tax_basis:<id>']`; `tax_depreciation:<asset>`; `finance.cashCents`; ledger accounts `equipment`, `structures`, `land`, `prepaid_expenses`, `cash`. Invariants: ledger cash = finance cash, safe-integer sweeps, ID uniqueness (`state/invariants.ts#assertStateInvariants` 127). **source-verified** |
| Observation | `get_nav_breakdown` prices `machinery`/`structures`/`land`/`prepaidExpenses` (`scoring.ts:812–814, 842–848`); `order_input` reports `dueDay`/`etaTick` | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` balanced posting (`ledger.ts:150–179`); NAV `computeNav` (`scoring.ts:1032`); land gain reclassified in `postLandSaleGain` (`tax.ts:1108–1224`) | source-verified |
| Exact symbols | `equipment-acquisition.ts#buyMachine` 48 / `#sellMachine` 78; `tax.ts#recordPurchaseBasis` 55, `#recordedPurchaseBasisCents` 78, `#recordPurchaseBasesFromLedger` 539, `#applyPendingAssetSaleGains` 1359; `infrastructure-assets.ts#buildFixedStructure` 794 / `#buildGrainBinStructure` 855 / `#buildFlowerCoolerStructure` 592; `parcel-transfers.ts#parcelClosingCostsCents` 83 / `#parcelCapitalGainCents` 91 | source-verified |

## Stage verdict

**Partially functional.** Machine and land acquisitions record basis once and
a rejected purchase returns untouched state, but (a) a sold machine can double
its basis (TAX-06), (b) structures never create a depreciable basis because the
only producers post `Build …` memos while the Night reader keys on
`Structure purchase ` (TAX-07), and (c) machine/structure sale memo ids do not
match the recorded basis key, making disposal-gain treatment timing-dependent
(TAX-09). Runtime behavior was not re-probed.
