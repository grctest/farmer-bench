# Stage 11 — Resale, auction and NAV

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no auction dice draw was executed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Constants and once-keyed posts verified; no fixed-seed hammer price claimed.

## Requirement
`resaleValueAtCondition` prices from persisted condition/hours; `auctionRealisedGrossCents` applies 3% fee + 15000 c transport, 4%/yr depreciation with 0.4 floor, ±10% noise, 7500 c relist; all outlets consume the same condition truth; cash/inventory post once; `scoreFarmRun` counts asset or proceeds, never both.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Condition/hours resale | Pass | `machinery.ts#resaleValueAtCondition` (506-518), `#realisticResaleValueCents` (580-595), `#machineSaleQuoteCents` (1905-1910) | `basis × condition/100` then hours/age depreciation + haircut; the sale quote and NAV read the same function. |
| Auction gross | Pass | `machinery.ts#auctionRealisedGrossCents` (1954-2010), `AUCTION_MARKET_NOISE_PCT=0.1` (1826), `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04` (1835), `AUCTION_MIN_AGE_FACTOR=0.4` (1837) | `book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−age×0.04) × (1+noise)`, noise from `uniform(seed,'machinery.auction',...)`. |
| 3% + 15000 c + 7500 c relist | Pass | `AUCTION_COMMISSION_RATE=0.03` (1820), `AUCTION_TRANSPORT_CENTS=15000` (1823), `AUCTION_RELIST_COST_CENTS=7500` (1829), `machinery.ts#auctionSettlement` (2108-), `tools/registry/machinery-auction.ts:237-267,293` | Commission/transport applied at settlement; failed reserve stamps `relistCostCents` once; relisting never charges it again. |
| Same condition truth all outlets | Pass | `machineSaleQuoteCents`, auction handler uses listing machine's `condition`/`engineHours`, `sell_machine` handler | Private sale, auction and relist all read persisted machine fields; no caller price label (`ignoredArgs` in sell handler). |
| Post once | Pass | `engine/ledger.ts#postLedgerEntry` once-key (150-171,270-294), `machinery-auction.ts` settlement | Once-key dedupe; `hasLedgerOnceKey`; `sellMachine`/auction remove machine from inventory and credit cash once. |
| NAV no double count | Pass | `scoring.ts:780-783` machinery NAV from `resaleValueCents`, `postLedgerEntry` cash recompute | Remaining asset counted while owned; after sale the asset is removed and cash credited — never both. |

## Complete trace
- **Public tool/action + schema:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` in `machinery.ts`/`machinery-auction.ts` registries; `get_machinery_status` discloses resale basis.
- **Registration / availability predicate:** `machineryToolEntries`, `auctionToolEntries` → `TOOL_REGISTRY`; phase M/A/E; auction settlement requires an open listing.
- **Handler:** sell computes `machineSaleQuoteCents`, posts ledger, calls `sellMachine`; auction handler draws realised gross, compares reserve, posts commission/transport or failed-sale fee once.
- **Engine mutation:** machine removal from `machinery.machines`, `ledger.postings`, `finance.cashCents` recomputed from ledger, auction listing status/`relistCostCents`.
- **Scheduler/Night caller:** not required; outlets are synchronous tool calls; NAV scoring on tick/terminal.
- **Persisted state / invariants:** `resaleValueCents`, `ledger.postings`, `auctionListings`; post-invoke invariants; ledger once-key uniqueness asserted (`ledger.ts:452-479`).
- **Observation / alert:** resale/quote fields in status; failed-sale code and `relistCostCents` disclosed; `IGNORED_SELL_MACHINE_PRICE_KEYS` echoes discarded caller labels.
- **Ledger / NAV settlement:** `postLedgerEntry` with once keys; scoring counts either the remaining machine's `resaleValueCents` or sale cash, not both.
- **Exact source symbols:** `engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#auctionMeetsReserve`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_RELIST_COST_CENTS`, `#AUCTION_MARKET_NOISE_PCT`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `engine/scoring.ts` machinery NAV; `engine/ledger.ts#postLedgerEntry`.

## Resolved since prior audit
No new prior finding maps here. The earlier report's "resale/auction/NAV" stage was Partially functional only because of the acquisition-time used-NAV gap (ROLL-USED-NAV), which is booked in stage 2; the outlet mechanics themselves are source-wired and unchanged.

## Findings
None at this stage (see ROLL-USED-NAV in [findings-and-fixes.md](findings-and-fixes.md) for the acquisition-side economics).

Back to the [pack index](README.md).
