# Stage 10 - Resale, auction and NAV

Verdict: **Fully functional** (source-verified). Finding GH-04 (Medium).

## Claim under test

At condition 60 the published resale is 800,000c, but a real sale must price the actual condition. Auction fees and buyer terms must come from source truth, not a caller price. Cash/receivables/NAV must post once. A worn or grounded header must fetch less; a sold header must leave inventory and NAV.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition pricing | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (541-552) reads the stable full-condition basis; `#realisticResaleValueCents` (598-640) applies hours/age and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; `#machineSaleQuoteCents` (1983-1988) is the canonical sale quote | source-verified |
| Direct sale | `sell_machine` (machinery.ts 1477-1613): caller price keys echoed in `ignoredArgs`, `LEASED_MACHINE` and `SALE_REQUIRES_LIEN_RELEASE` guards, `MACHINE_IN_USE`, `auctionSettlement` (3% commission + 15,000c transport), one balanced ledger post, then `sellMachine` removes the fleet record | source-verified |
| Auction | `src/farmbench/tools/registry/machinery-auction.ts` (45.5-45.7): `auctionRealisedGrossCents` (machinery.ts 2032-2088) from book, condition, hours, age, seeded noise; reserve check; failed reserve posts no fee; sold removes the machine (320-325) | source-verified |
| NAV | `src/farmbench/engine/scoring.ts` 814-817 sums `machine.resaleValueCents`; sold machine is gone from `state.machinery.machines` | source-verified |
| Worn fetches less | Condition factor and hours factor are monotone decreasing in `auctionRealisedGrossCents`; `resaleValueAtCondition` is linear in condition | source-verified |

## GH-04 (Medium): opening-fleet NAV anchor exceeds the immediate sale quote

For the opening header: `fullConditionValueCents = 800000 * 100 / 60 = 1,333,333`; at condition 60, `resaleValueAtCondition` = 800,000. NAV uses the persisted 800,000 directly (`scoring.ts` 814). The sale quote runs `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts` 127-142) with `engineHours = 0`, `ageYears = 0`, haircut 0.25: `800000 * (1 - 0 - 0) * 0.75 = 600,000`. So an agent can hold a header booked at 800,000 and receive only 600,000 by selling it that day; after any wear the NAV write also applies the haircut, so the opening figure is a one-tick overstatement.

Fix: stamp opening-fleet machines through `withRecomputedResale` (or publish the haircut-adjusted anchor in `starting_fleet`) so NAV and the sale quote share one basis. Positive regression: opening NAV equals `machineSaleQuoteCents` at opening. Negative: a maintained machine's NAV still exceeds a worn one's.

## Notes

- A leased header has resale 0 and is refused by `sell_machine` (`LEASED_MACHINE`), so it cannot mint NAV.
- Auction and direct sale both remove the machine; `closeMachineAuctionListings` closes open listings on direct sale.
