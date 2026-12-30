# 11. Resale, auction and NAV

## Scope

`resaleValueAtCondition` prices from persisted condition and hours; `auctionRealisedGrossCents` applies 3 % plus 15,000¢ transport, 4 %/year depreciation with a 0.4 floor, ±10 % noise and 7,500¢ relist. Private sale, auction and relist consume the same condition truth; `postLedgerEntry` posts cash and inventory once; `scoreFarmRun` counts either the asset or the proceeds in NAV, never both.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Resale from persisted condition | `resaleValueAtCondition` (`engine/machinery.ts` 493) — full-condition value × condition | source-verified | Pass — `fullConditionValueCents` is the catalog new price 8,500,000; condition read from state |
| Resale from hours/age | `realisticResaleValueCents` (`engine/machinery.ts` 569) → `appraisalResaleCents` (`engine/transaction-friction.ts` 122): wear = min(0.6, h/5000), aging = min(0.4, 0.05·yr), haircut 0.25 | source-verified | Pass — the live appraisal is consistent across NAV, private sale and auction |
| 3 % + 15,000¢ settlement | `auctionSettlement` (`engine/machinery.ts` 2218) uses `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000` | source-verified | Pass |
| ±10 % noise | `AUCTION_MARKET_NOISE_PCT = 0.1` (`engine/machinery.ts` 1901), `auctionRealisedGrossCents` (2058) seeds the `machinery.auction` stream | source-verified | Pass |
| Relist fee 7,500¢ | `AUCTION_RELIST_COST_CENTS = 7_500` (`engine/machinery.ts` 1904), `relist_machine_auction`, `get_quote` `relistFeeCents` | source-verified | Pass — one-shot at a failed settlement |
| 4 %/yr / 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (1913), `AUCTION_MIN_AGE_FACTOR = 0.4` (1914), `AUCTION_HOURS_SCALE = 4000` (1912) | source-verified | **Fail (BEET-06)** — all three have zero callers; the live appraisal is `transaction-friction.ts` (5 %/yr aging cap 0.4 on the wear+aging sum, 0.6 wear cap at 5,000 h) |
| Auction quote bounded by NAV | `machineryAuctionQuoteFor` (`tools/registry/machinery-auction.ts`) caps the hammer at `navMark × (1 + 0.10)` from `resaleValueCents` | source-verified | Pass — no caller-supplied hammer |
| Private sale / auction / relist use the same truth | `sell_machine` (`tools/registry/machinery.ts` 1503) calls `machineSaleQuoteCents`; auction calls the same `realisticResaleValueCents` basis | source-verified | Pass |
| One-shot cash posting | `postLedgerEntry` (`engine/ledger.ts` 150) + once-keys; sold machine removed from `state.machinery.machines` | source-verified | Pass |
| Leased kit cannot be sold | `sell_machine` refuses `leased === true`; leased `resaleValueCents = 0` | source-verified | Pass |
| NAV counts asset XOR proceeds | `scoreFarmRun` (`engine/scoring.ts` 1408) sums `machine.resaleValueCents` into `machinery`; sold machines are removed, proceeds land in cash | source-verified | Pass — no double count |
| Sale is blocked while bound/liened | `sell_machine` bound/in-use guard, lien guard, book-value cap against the live equipment balance | source-verified | Pass |
| Used-purchase NAV destruction | `buy_machine` used path stamps `resaleValueCents` via `realisticResaleValueCents` | source-verified | **Fail (BEET-05)** — resale ≈ 2.22 M¢ vs 4.46 M¢ paid |

## End-to-end trace

- **Public tool/action**: `sell_machine` (`action: 'sell'`), `list_machine_auction` (`machinery-auction.ts` 106), `settle_machine_auction`, `relist_machine_auction`, `get_machinery_status`, `get_nav_breakdown`.
- **Schema**: `sell_machine` requires `machineId`; auction tools take `machineId` (+ bid/listing args); closed schemas.
- **Handler**: `sell_machine` 1503; auction handlers in `machinery-auction.ts`.
- **Engine mutation**: machine removed; `equipment` credit / `cash` debit posted; auction commission/transport posted; relist fee posted.
- **Scheduler/Night**: auction settlement at the scheduled day; `settle_machine_auction` handler.
- **Persisted state**: `state.machinery.machines[]`, `state.machineAuctions[]`, ledger, once-keys.
- **Observation/alert**: `get_machinery_status` resale; `get_nav_breakdown` (`machinery` section); auction listing status.
- **Ledger/NAV**: sale proceeds to `cash`, asset `equipment` credit; NAV counts the remaining asset or the cash, not both.
- **Invariants**: `assertStateInvariants` after invoke and at tick close.
- **Exact source symbols**: `resaleValueAtCondition`, `realisticResaleValueCents`, `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `auctionSettlement`, `AUCTION_COMMISSION_RATE`, `AUCTION_TRANSPORT_CENTS`, `AUCTION_RELIST_COST_CENTS`, `AUCTION_MARKET_NOISE_PCT`, `scoreFarmRun`.

## Verdict

**Partially functional.** Resale, auction, relist, one-shot settlement and NAV are wired and consume persisted condition truth. Two gaps: the advertised 4 %/yr · 0.4-floor depreciation constants are dead code that disagrees with the live 5 %/yr shared appraisal (BEET-06), and the used purchase stamps an NAV far below what was paid (BEET-05).
