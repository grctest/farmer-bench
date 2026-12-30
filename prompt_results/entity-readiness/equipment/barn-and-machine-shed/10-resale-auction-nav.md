# 10. Resale, auction and NAV.

## Scope

At condition 70 the barn resales for 2 500 000c and the shed for 2 000 000c, but a real disposal prices actual condition and damage. Verify `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of a sell action, that the price comes from source truth rather than a caller label, and that cash and NAV post once.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Sell action exists and is registered | `sell_structure` (`structures.ts:219`, domain `machinery`, `M/A/E`) | source-verified | Passes |
| Price is engine-quoted, caller price ignored | `structureSaleGrossCents = min(structureResaleValueAtCondition(structure), structureSaleBasisCents(structure))`; `IGNORED_STRUCTURE_PRICE_ARGS` + `IGNORED_STRUCTURE_TRANSPORT_ARGS` echoed in `ignoredArgs` | source-verified + in-process source evaluation | Passes; `priceCents: 1` is echoed, not used (BMS-09) |
| Condition-priced, not fixed | `structureResaleValueAtCondition` → `resaleValueAtCondition` (`machinery.ts:493`) from the stamped full-condition basis (`machinery.ts:527` `applyStructureConditionWrite`) | source-verified + in-process source evaluation | Passes; stormed barn (cond 30) quotes 1 071 429c, fresh barn 2 500 000c |
| Auction commission + transport | `auctionSettlement` = 3% (`AUCTION_COMMISSION_RATE`) + `AUCTION_TRANSPORT_CENTS = 15 000` | source-verified + in-process source evaluation | Passes; barn gross 2 500 000 → net 2 410 000; shed gross 2 000 000 → net 1 925 000 |
| No sale above booked cost basis | fail-closed `grossCents > bookedCostCents → PRECONDITION_FAILED` | source-verified | Passes; opening barn bookedCostCents 3 571 429 ≥ 2 500 000 |
| Occupancy blocks disposal | `structureInUse` blocks on perennial block, processing/post-harvest line, stored inventory, fuel delivery, herd housing, laid-up machine, energy site, digester, active work order | source-verified + in-process source evaluation | **Partial**: the laid-up-machine block works (`draw_machine_from_layup` names the exit); the herd block is unreachable for HSG housing ids (F-BMS-01) |
| A sold structure does not leave dangling refs | sale strips `herd.housingId` / `machine.layUpStructureId` matches, retires the linked infrastructure asset + pond, `assertStructureReferences` guards machines | source-verified | Passes |
| Cash and NAV post once | one `postLedgerEntry` (cash debit, structures credit, other_income/losses), then `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified | Passes |
| NAV counts both structures and their clearances | `scoring.ts#structureNavBasisCents` + `structures` bucket; `pondStructureConditionCents` for ponds | source-verified | Passes |
| Booked-basis effect | opening structures carry `costBasisCents === undefined` and the `structures` ledger account starts at 0, so `bookValueCents = 0` and the whole net proceeds post to `other_income` as `gainCents` | source-verified + in-process source evaluation | **Finding F-BMS-07** (income inflation for gifted opening assets) |

## Observed sale settlements (opening state, in-process)

| Structure | Condition | Gross | Commission | Transport | Net proceeds | Book value | Gain booked |
|---|---|---|---|---|---|---|---|
| `barn` | 70 | 2 500 000 | 75 000 | 15 000 | 2 410 000 | 0 | 2 410 000 |
| `machine_shed` | 70 | 2 000 000 | 60 000 | 15 000 | 1 925 000 | 0 | 1 925 000 |

Sell-then-rebuild round trip: gross proceeds 4 335 000; rebuild cost 3 600 000; rebuilt barn 2 000 sq_ft condition 100 is booked at **2 000 000** resale (capped at cost) and the shed at 1 600 000. Total asset value before 4 500 000 → after 3 600 000 + 735 000 cash = 4 335 000, i.e. a **−165 000 NAV** round trip (the commission + transport). No NAV mint, but the rebuilt 100-condition barn is valued below the opening 70-condition barn (F-BMS-05).

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **mostly functional**; income-basis and valuation-consistency findings

