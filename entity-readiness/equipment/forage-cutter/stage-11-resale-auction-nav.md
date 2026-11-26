# Stage 11 — Resale, auction and NAV

Verdict: **Fully functional** for owned cutters. `resaleValueAtCondition`, auction gross/noise/depreciation, commission/transport settlement and NAV counting all consume persisted condition and hours, with a single-writer cash/inventory posting. Two residual gaps are recorded: the `LEASED_MACHINE` auction guard is dead (FC-08) and cold-exposure resale recomputation bypasses the shared appraisal basis (FC-13).

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` registered once |
| Reachable | Pass | Phase `M/A/E`; lien, in-use, duplicate-listing and closed-listing guards |
| Executed | Pass | Settlements post through `applyEffects`; `sellMachine` removes asset once |
| Effective | Pass | Condition, hours and age drive gross; fees netted; caller prices ignored |
| Observable + recoverable | Pass | `not_sold` + `NEEDS_RELIST`, relist cost, reserve result, `gainCents/lossCents` |
| Settled + durable | Pass | Cash debited once, asset removed; NAV counts asset *or* proceeds, never both |
| Repeatable + economical | Pass | A second listing uses a new `listingId`; no cash mint on failed reserve |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Resale from persisted condition/hours | `machinery.ts:266-278,305-315,1151-1153` | `resaleValueAtCondition` from `fullConditionValueCents`; `machineSaleQuoteCents` applies appraisal with hours/age/haircut | source-verified |
| 3% + 15,000¢ transport | `machinery.ts:1107-1109,1300-1319` (`auctionSettlement`) | `commission = round(gross×0.03)`, `net = max(0, gross−commission−15000)` | source-verified |
| 4%/year, 0.4 floor, ±10% noise | `machinery.ts:1111-1123,1195-1248` | `ageFactor=max(0.4,1−years×0.04)`; noise from `machinery.auction` RNG; `hoursFactor=1/(1+hours/4000)` | source-verified |
| 7,500¢ relist | `machinery.ts:1115`; `machinery-auction.ts#relist` | `AUCTION_RELIST_COST_CENTS` posted on relist | source-verified |
| Private sale uses same condition truth | `registry/machinery.ts:526-630` | `machineSaleQuoteCents`, `auctionSettlement`, `resaleValueAtCondition` all engine-derived | source-verified |
| Single cash/inventory posting | `registry/machinery.ts:559-610`, `applyEffects` | balanced entries; `sellMachine(...,{cashAlreadyPosted:true})` | source-verified |
| NAV single count | `scoring.ts:461-464` | machinery = Σ `machine.resaleValueCents`; sold asset removed, cash credited | source-verified |
| Leased guard dead | `machinery-auction.ts:44-49`; `registry/machinery.ts:785-811` | no `leased:true` stamped on lease-created machine | source-verified |
| Cold-exposure basis drift | `machinery-system.ts:1111-1113` | recomputes resale without `realisticResaleValueCents` | source-verified |

## Full trace

1. **Public tool/action + schema.** `sell_machine({machineId})`; `list_machine_auction({machineId, reservePriceCents?})`; `settle_machine_auction({listingId})`; `relist_machine_auction({listingId})`.
2. **Registration/availability.** `auctionToolEntries` spread into `machineryToolEntries` (`registry/machinery.ts:634`); all phase `M/A/E`.
3. **Handler.** `sell_machine` checks lien (`lienSaleGuard`), in-use (`boundMachineIds`), quotes engine settlement, posts entries, calls `sellMachine`; auction tools mirror with listing state machine.
4. **Engine mutation.** Asset removal from `state.machinery.machines`; listing status transitions `open→sold|not_sold→relisted`; cash from `accountBalanceCents`.
5. **Scheduler/Night caller.** None required for settlement; `assertStateInvariants` at commit boundaries.
6. **Persisted state + invariants.** `machineAuctions`, machinery list, ledger postings; `assertLedgerBalanced`, cash invariant, unique IDs.
7. **Observation/alert.** Handler data exposes `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `gainCents`, `lossCents`, `reserveMet`, `noisePct`; `get_machinery_status` exposes sale quote and condition-at-resale.
8. **Ledger/NAV settlement.** Cash/inventory/other_income/equipment_disposal_loss entries posted once; NAV counts remaining asset or cash proceeds exactly once.
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

- **FC-08 (Medium):** `LEASED_MACHINE` auction guard is unreachable because the lease tool never stamps `machine.leased=true`; `sell_machine` has no equivalent guard.
- **FC-13 (Low):** cold-exposure write path recomputes resale from `fullConditionValue×condition` without the appraisal/haircut used by sale quote and NAV.
