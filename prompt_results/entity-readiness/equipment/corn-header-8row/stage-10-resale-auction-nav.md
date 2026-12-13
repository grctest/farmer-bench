# Stage 10 - Resale, auction and NAV

Verdict: **Fully functional** (source-verified). Finding GH-04 (Medium).

## Claim under test

At condition 60 the published resale is 700,000c, but a sale prices actual condition. Auction fees and buyer terms come from source truth, cash/NAV post once, a worn/grounded header fetches less, a sold header leaves inventory, and `scoreFarmRun` counts the disposal.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition pricing | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` 541-552; `#realisticResaleValueCents` 598-640 (hours/age, 25% haircut); `#machineSaleQuoteCents` 1983-1988 | source-verified |
| Direct sale | `sell_machine` (machinery.ts 1477-1613): caller price keys in `ignoredArgs`; `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`; `auctionSettlement` (3% + 15,000c); one balanced post; `sellMachine` removes the record | source-verified |
| Auction | `src/farmbench/tools/registry/machinery-auction.ts` (45.5-45.7): `auctionRealisedGrossCents` (`machinery.ts` 2032-2088) from book/condition/hours/age/seeded noise; reserve; failed reserve charges no fee; sold removes the machine (320-325) | source-verified |
| NAV | `src/farmbench/engine/scoring.ts` 814 sums `resaleValueCents`; sold machines are absent | source-verified |
| Worn fetches less | Linear condition factor and hours factor are monotone decreasing | source-verified |

## GH-04 (Medium): opening NAV anchor exceeds the immediate sale quote

Opening: full-condition basis `700000*100/60 = 1,166,667`; NAV uses the persisted 700,000 (`scoring.ts` 814). The sale quote is `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts` 127-142) with 0 hours/age and 25% haircut: `700000 * 0.75 = 525,000`. The opening figure is therefore 33% above what a same-day sale pays, and after any wear the NAV write applies the haircut too.

Fix: stamp opening-fleet machines through `withRecomputedResale` or publish the haircut-adjusted anchor. Positive regression: opening NAV equals the opening sale quote. Negative: a maintained header still values above a worn one.

## Notes

- A leased header has resale 0 and `sell_machine` refuses it (`LEASED_MACHINE`), so it mints no NAV.
- Direct sale closes open auction listings (`closeMachineAuctionListings`).
