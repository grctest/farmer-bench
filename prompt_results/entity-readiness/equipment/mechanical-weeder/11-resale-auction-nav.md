# Stage 11 — Resale, auction and NAV

**Stage verdict: Fully functional (same used-basis caveat as Stage 2).** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| `resaleValueAtCondition` from persisted condition/hours | Pass | `resaleValueAtCondition` scales stable full-condition basis by condition (`engine/machinery.ts#resaleValueAtCondition` line 506); `realisticResaleValueCents` adds hours/age/haircut (line 580); `machineSaleQuoteCents` (line 1905) is the sale authority | source-verified |
| Auction 3% + 15,000¢ transport, 4%/yr, 0.4 floor, ±10% noise, 7,500¢ relist | Pass | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000`, `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `AUCTION_MARKET_NOISE_PCT = 0.1`, `AUCTION_RELIST_COST_CENTS = 7_500` (`machinery.ts` lines 1820–1837); `auctionRealisedGrossCents` (line 1954), `auctionSettlement` (line 2106) | source-verified |
| Private sale, auction, relist consume same condition truth | Pass | `sell_machine` quotes `machineSaleQuoteCents(machine)`; `list/settle/relist_machine_auction` pass `bookCents = fullConditionValueCents(machine)` into `auctionHammerWithReserve` (`tools/registry/machinery-auction.ts` lines 213–293); relist uses persisted `relistCostCents` | source-verified |
| Cash and inventory posted once | Pass | `postLedgerEntry` balanced/monotonic `POST-` sequence (`engine/ledger.ts#postLedgerEntry`); failed reserve posts flat fee once at settlement, relist never recharges (`machinery-auction.ts` lines 237–269, 489–504) | source-verified |
| NAV counts asset or proceeds, never both | Pass | `scoreFarmRun` sums `machine.resaleValueCents` into `machinery` bucket (`engine/scoring.ts` lines 780–781); sale removes the fleet row (`equipment-acquisition.ts#sellMachine`) so proceeds live in cash only; forced basis haircut `machinery: 0.75` (line 1056) | source-verified |
| Leased kit cannot be sold/auctioned | Pass | `lease_machine` description and `realisticResaleValueCents` returns 0 for `leased === true` (`machinery.ts` line 585); auction tools refuse leased listings | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `sell_machine` (`machineryToolEntries` order 45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7) — each with hand-written or generated closed schemas admitting machine id, reserve, optional price aliases echoed as `ignoredArgs` (`IGNORED_STRUCTURE_PRICE_ARGS` sibling policy).
- **Registration/availability predicate.** `machineryToolEntries` spreads `auctionToolEntries` (`tools/registry/machinery.ts#machineryToolEntries` line 1607); one entry each; phase `M/A/E`.
- **Handler.** `sell_machine.invoke` prices from `machineSaleQuoteCents`, posts cash/equipment/gain-loss once, removes fleet row; auction handlers draw seeded gross, check reserve, post commission/transport or failed fee.
- **Engine mutation.** Fleet row removed; `finance.cashCents` recomputed from ledger; auction listing status `open`/`not_sold`/`relisted`/`sold` persisted with `relistCostCents`.
- **Scheduler/Night caller.** Sale/auction are dispatcher-synchronous; `repossessExpiredLeases` is the Night counterpart for leased kit (`machinery-system.ts` line 679).
- **Persisted state & invariants.** `state.machinery.machines[]`, `state.machinery.auctionListings`, `finance.cashCents`; ledger once keys. `assertStateInvariants` enforces unique ids, safe-integer money, cash ↔ ledger parity; `assertLedgerBalanced` on every check.
- **Observation/alert.** `get_machine_status` / `get_nav_breakdown` publish resale and machinery NAV bucket with basis labels; failed auction posts a `NOT_SOLD` notice with `relist_machine_auction` enabling tool.
- **Ledger/NAV settlement.** Balanced postings: `cash` debit, `equipment` credit, `other_income`/`losses` balancing for gain/loss; auction commission/transport/net via `auctionSettlement`; no double count in `computeDetailedNav`.
- **Exact source symbols.** `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionHammerWithReserve`, `#auctionSettlement`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_RELIST_COST_CENTS`, `#USED_MACHINE_SALE_HAIRCUT_PCT`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `scoring.ts#scoreFarmRun`, `#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `equipment-acquisition.ts#sellMachine`.

## Findings for this stage

**MW-USED-NAV (Medium, open)** — the same condition/hours/haircut stack that prices resale also mints the used unit's opening NAV far below its 472,500¢ purchase price (195,750¢). See [findings-and-fixes.md](findings-and-fixes.md).

Back to [index](README.md).
