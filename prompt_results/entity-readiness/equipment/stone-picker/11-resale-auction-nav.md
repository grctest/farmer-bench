# 11 — Resale, auction and NAV

Stage verdict: **Fully functional (source-verified)** with one low-severity
constant-drift finding (F-04).
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Resale from condition | `resaleValueAtCondition(asset, condition) = round(fullConditionValue × condition / 100)` | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | source-verified |
| Resale from hours/age | `realisticResaleValueCents` = `appraisalResaleCents({condition value, engineHours, ageYears, haircutPct: 0.25})` | `#realisticResaleValueCents`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` | source-verified |
| Live wear/age law | `wear = min(0.6, hours/5000)`; `aging = min(0.4, ageYears×0.05)`; haircut 0.25 | `transaction-friction.ts#appraisalResaleCents` | source-verified |
| Dead auction constants | `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `AUCTION_HOURS_SCALE = 4000` declared but have **no live callers** (**F-04**) | `src/farmbench/engine/machinery.ts`; rg confirms zero consumers | source-verified |
| Auction gross | `auctionRealisedGrossCents` starts from `appraisalResaleCents` (single valuation authority) and adds ±10% `machinery.auction` noise (`AUCTION_MARKET_NOISE_PCT = 0.1`) | `#auctionRealisedGrossCents` | source-verified |
| Auction settlement | `auctionSettlement(gross)` = gross − 3% commission (`AUCTION_COMMISSION_RATE = 0.03`) − transport (`AUCTION_TRANSPORT_CENTS = 15_000`) | `#auctionSettlement` | source-verified |
| Relist | `relist_machine_auction` reopens a `not_sold` listing without a second fee; the flat `AUCTION_RELIST_COST_CENTS = 7_500` is posted once at failed settlement | `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| NAV ceiling | `machineryAuctionQuoteFor` caps the hammer at `navMark × 1.1`, so the auction cannot pump NAV | `machinery-auction.ts#machineryAuctionQuoteFor` | source-verified |
| Same condition truth across paths | private sale uses `machineSaleQuoteCents` (`realisticResaleValueCents`); auction starts from the same basis and caps at persisted `resaleValueCents`; relist re-quotes via the same helper | `sell_machine`; `machineryAuctionQuoteFor`; `relist_machine_auction` | source-verified |
| Cash/inventory post once | `sell_machine` / auction settlement use `postLedgerEntry` with balanced `cash` / `equipment` / gain / loss entries; no inventory lot is minted for a machine | `sell_machine`; auction settlement | source-verified |
| NAV counts one or the other | `scoreFarmRun` sums `machine.resaleValueCents`; the sale removes the machine from `machinery.machines` and credits cash, so it is counted once | `src/farmbench/engine/scoring.ts`; `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | source-verified |
| Lease cannot be sold/auctioned | `LEASED_MACHINE` in `sell_machine`, `list_machine_auction`, `relist_machine_auction` | handlers | source-verified |
| Liens | `lienSaleGuard` refuses `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` | `sell_machine`; `machinery-auction.ts` | source-verified |
| In-use guard | `MACHINE_IN_USE` while bound to a live work order; herd references also block | handlers | source-verified |

## Trace

- **Tools**: `sell_machine` (`order 45`, `'M/A/E'`), `list_machine_auction`
  (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7).
- **Handler**: `src/farmbench/tools/registry/machinery.ts#sell_machine`;
  `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`.
- **Engine mutation**: `sellMachine` removes the record and detaches it from
  surviving machines; auction settlement removes the machine on a hammer that
  clears reserve.
- **Scheduler/Night**: auction settlement is a direct tool call (no Night
  automatic); `sell_machine` is direct.
- **Persisted state**: `machinery.machines`, `machineAuctions[]`, `ledger`,
  `finance.cashCents`.
- **Observation/alert**: `get_machinery_status` and auction quote data expose
  book, NAV mark, hammer, noise, commission, transport and net; `MACHINE_AUCTION_UNSOLD`
  notice names `relist_machine_auction`.
- **Ledger/NAV**: balanced cash/equipment/gain/loss entries; one post; machine
  or proceeds never both in NAV.
- **Invariants**: `assertStateInvariants` on post-invoke; auction seams
  validated by `assertAuctionSeams`.

## Findings

- **F-04 (Low)** — the three published auction constants
  (`AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`,
  `AUCTION_HOURS_SCALE`) are dead; live age/wear comes from
  `appraisalResaleCents` at 5%/yr and 1/5000 h. The prompt/doc claim of a 4%/yr
  age depreciation with a 0.4 floor is not what runs.
- **F-05 (Low)** — `sell_machine`, `list_machine_auction` and
  `relist_machine_auction` set `enablingTool: 'terminate_lease'` for a leased
  machine, but `terminate_lease` only cancels land leases
  (`state.leases.agreements`). The real recovery is the lease-expiry
  repossession; the hint is a dead end.
