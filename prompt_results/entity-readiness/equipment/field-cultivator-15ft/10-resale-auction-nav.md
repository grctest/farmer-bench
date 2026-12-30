# 10. Resale, auction and NAV

## Scope

Verify `resaleValueAtCondition` prices the cultivator from real condition and
hours against the 600,000¢ reference, and that `auctionRealisedGrossCents`
applies 3 % commission plus 15,000¢ transport, 4 %/yr depreciation with a 0.4
floor, ±10 % noise and a 7,500¢ relist on a failed sale. Check `scoreFarmRun`
counts the implement and any receivable in NAV, a lease return removes it, and
no sale posts twice across a tick or year boundary.

## Verdict

**Partially functional** — resale, auction, settlement, relist and NAV are
live and once-posted. The used-acquisition basis (FC-02), the dead legacy
depreciation constants (FC-05) and the stale FC-03 test (FC-06) reduce the
stage.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Book resale | `get_machinery_status` `resaleValueCents` | any phase | `resaleValueAtCondition(machine, condition) = round(fullConditionValueCents × condition / 100)`; `realisticResaleValueCents` additionally applies `appraisalResaleCents`: wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears×0.05)`, haircut 0.25 (leased → 0) | recomputed on every condition write; opening fleet unit: 1,000,000 × 0.6 × 0.75 = 450,000 | status reports `catalogResaleAnchorCents: 600,000` and the appraisal quote; `fullConditionValueCents` 1,000,000 | NAV counts the quote | `src/farmbench/engine/machinery.ts:493-541`, `:550-586`; `src/farmbench/engine/transaction-friction.ts:122-137` | `source-verified`; FC-02/FC-06 |
| Auction quote | `list_machine_auction {machineId, reserveCents?}` | domain `machinery`, phase `*`; refuses leased (`LEASED_MACHINE`), busy (`MACHINE_IN_USE`), already listed, no cap | `machineryAuctionQuoteFor` builds the gross from the same appraisal authority with ±10 % market-day RNG noise; `auctionRealisedGrossCents` is the pure gross helper | listing persisted on `machinery.auctions`; no machine mutation until settle | response exposes the quote and settlement preview | no cash until settle | `src/farmbench/tools/registry/machinery-auction.ts:52-105`, `:106-250`; `src/farmbench/engine/machinery.ts:2058-2125` | `source-verified` |
| Auction settlement | `settle_machine_auction {machineId}` | phase `*` | on sale: `auctionSettlement(gross, 15,000)` = gross − 3 % commission − 15,000 transport, posts once, removes the machine and detaches sold attachments; on reserve failure: posts 7,500 relist fee once with a once-key, marks `not_sold`, `enablingTool: 'relist_machine_auction'` | machine removed from `machinery.machines`; sold attachment ids cleared from surviving machines; listing status | `NEEDS_RELIST` notice → `relist_machine_auction`; sale result states cash/equipment/gain-loss | one `cash` debit, gain/loss post; no double post on replay | `src/farmbench/engine/machinery.ts:1895-1910`, `:2218-2255`; `src/farmbench/tools/registry/machinery-auction.ts:252-560` | `source-verified` |
| Relist | `relist_machine_auction {machineId}` | phase `*` | charges 7,500¢ and returns the listing to open | listing status open | response code | one 7,500 cash credit | `src/farmbench/tools/registry/machinery-auction.ts:562+` | `source-verified` |
| Sale direct | `sell_machine {machineId}` | `M/A/E`; leased → `LEASED_MACHINE` | `sellMachine` removes the machine, detaches bindings and credits proceeds | machine gone; invariants keep unique ids | `ALREADY_SETTLED`-style guards through the ledger once-key | one cash post | `src/farmbench/engine/equipment-acquisition.ts:90-140`; `src/farmbench/tools/registry/machinery.ts:1503+` | `source-verified` |
| NAV / scoring | `scoreFarmRun` | end-of-run | `collectRawSums` sums `machine.resaleValueCents` into machinery NAV (machinery valued at the haircut); receivables included in `computeNav` via `pricers.accountBalance(state,'receivables') + exportReceivableCents` | persisted NAV snapshot; `hashState` / `navSnapshot` consistency | response `nav` breakdown lists machinery and receivables | scoring evidence | `src/farmbench/engine/scoring.ts:862-910`, `:1007-1141`, `:1408+` | `source-verified` |
| Lease return | Night obligations | leased and expired | `machineryLeaseNight` removes the leased unit and emits `LEASE_RETURN`; leased units are worth 0 in NAV and refused by sell/auction | machine removed once; no gain post | `LEASE_RETURN` notice | no cash proceeds | `src/farmbench/engine/finance/obligations-night.ts:504+`; committed test FC-04 | `source-verified`; committed test FC-04 |
| Legacy constants | n/a | — | `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `AUCTION_HOURS_SCALE = 4000` are exported but not read by the live hammer (FC-05) | — | — | live curve is 0.05/yr in `appraisalResaleCents` | `src/farmbench/engine/machinery.ts:1908-1920`; `src/farmbench/engine/transaction-friction.ts:133-135` | `source-verified` |

## Trace

1. **Book**: a condition-60 opening cultivator has a 600,000¢ catalogue anchor;
   the same-day appraisal quote (25 % haircut, 0 hours) is 450,000¢, and NAV
   counts the quote. Condition drops reduce the quote proportionally and
   re-run the 25 % haircut.
2. **Auction**: listing prices the gross from the appraisal authority with
   ±10 % noise, then `settle_machine_auction` applies 3 % commission +
   15,000¢ transport once. A reserve failure posts 7,500¢ and offers
   `relist_machine_auction`. A leased unit cannot be listed or sold.
3. **NAV**: `scoreFarmRun` adds machinery at the post-haircut appraisal and
   receivables; a lease return removes the unit with no proceeds.
4. **Once-only**: replaying a settlement or reap of the same listing guards on
   the ledger once-key and the listing status, so no sale posts twice across
   a tick or year boundary.

## Gaps

- **FC-02 (Medium).** Used purchase books the 630,000¢ unit at 261,000¢.
- **FC-05 (Low).** The exported 4 %/yr age constants are dead; the live
  hammer uses 5 %/yr. The stage's published "4 %/yr, 0.4 floor" no longer
  matches source.
- **FC-06 (Low).** The committed FC-03 acceptance expectation (`600,000`)
  conflicts with the post-haircut 450,000 closing NAV.

## Evidence classes

- `source-verified`: appraisal math, auction quote/settlement, relist, NAV
  sums, lease return.
- `committed-artifact`: FC-03, FC-04, FC-14.
- `runtime-probed`: none.

