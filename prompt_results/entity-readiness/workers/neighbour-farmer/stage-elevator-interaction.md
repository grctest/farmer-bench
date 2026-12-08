# Stage 10 — Interaction with the elevator, buyer and co-op

## Verdict
**Partially functional.**

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 10 | elevator sale | `spotQuoteForLot(... COUNTERPARTY.elevator)` | market-system | quote from reputation | sale handler | lot, cash | price/terms | `postLedgerEntry` | `market-system.ts:1607` | source-verified |
| 10 | shared queue | farm + NPC booked bushels | elevator | idle cost from unified queue | tick | bookings | idle cost | dockage/freight | `elevator.ts:1385-1410` | source-verified |
| 10 | settlement ticket | `buildSettlementTicket` | elevator | grade/dockage/moisture | sale | ticket | ticket fields | cash | `elevator.ts` | source-verified (symbol) |
| 10 | buyer standing | elevator sale records under `COUNTERPARTY.elevator` | buyer-standing | standing update | sale | reputation | band | price/terms | `buyer-standing.ts:26-34` | source-verified |
| 10 | co-op | `COUNTERPARTY.coop`, `coopContract` | reputation | standing | sale | reputation | band | price/terms | `reputation.ts:38-40` | source-verified |

## Trace
Elevator sales quote from the persisted elevator reputation and record standing back under
`COUNTERPARTY.elevator` (`market-system.ts:1607`, `buyer-standing.ts:26-34`). The receiving queue is
shared between farm and NPC arena bookings, and idle cost is priced from that unified queue
(`elevator.ts:1385-1410`). Settlement tickets apply grade/dockage/moisture gates.

## Limits
- **[Corrected in enhancement pass]** Contested elevator slots are farm-vs-per-competitor arena
  including `npc-hansen`: `elevatorSlots` books each catalog competitor's contractor share
  (`src/farmbench/engine/competitor-arena.ts:110-120`) from
  `src/farmbench/catalog/data/competitors/competitors.json:5-17`. The original claim that
  `npc-hansen` does not exist is invalid.
- I did not verify that neighbour standing *directly* changes elevator slot access; the queue reads
  bookings, and standing affects prices/terms through the reputation path. The prompt's claim that
  neighbour standing affects slot access is therefore not established. Partial.
- I did not confirm that `npc-hansen`'s corn/soybean/wheat compete in the same sale channels as the
  player; the catalog lists its crop ids but channel-level participation was not traced.
