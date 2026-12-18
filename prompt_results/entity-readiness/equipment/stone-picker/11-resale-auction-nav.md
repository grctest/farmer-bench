# Stage 11: Resale, auction and NAV

**Stage verdict: Partially functional.** Evidence class **source-verified**; no runtime probe. All outlets consume the same persisted condition/hours; the used-acquisition NAV basis remains open (ST-USED-NAV).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` registered |
| Reachable | PASS | leased/lien/busy guards; cash and reserve checks; quote from persisted state |
| Executed | PASS | handlers post balanced ledger entries and remove/dispose the asset once |
| Effective | PASS | resale from condition + hours + age + haircut; auction gross ±10% noise, 3% + 15,000¢ fees |
| Observable and recoverable | PASS | caller price labels echoed in `ignoredArgs`; `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` |
| Settled and durable | PASS | proceeds cash posted once; NAV sums machine resale, no asset/proceeds double count |
| Repeatable and economical | PARTIAL | relist once-charged fee; **ST-USED-NAV** acquisition drop; no fixed-seed run |

## Complete trace

- **Public tools/schema:** `sell_machine` (`tools/registry/machinery.ts` line 1460, closed schema, price-label keys ignored), auction entries `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`tools/registry/machinery-auction.ts` lines 31/132/390) with `reservePriceCents` and `reserve_price_cents` aliases.
- **Registration/availability:** phase `M/A/E`; guards before posting — `LEASED_MACHINE` (`enablingTool: 'terminate_lease'`), `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` (`enablingTool: 'cancel_work_order'`), auction `not_sold`/leased/relist-status checks.
- **Quote math (`machinery.ts`):**
  - `resaleValueAtCondition` (line 506) = `fullConditionValueCents × condition / 100`; `realisticResaleValueCents` (line 580) applies condition once then `appraisalResaleCents` (hours wear ≤0.6, age ≤0.4, 0.25 haircut); `machineSaleQuoteCents` (line 1905) is the single primary-sale authority.
  - `auctionRealisedGrossCents` (line 1954) = `book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−0.04×ageYears) × (1+noise)` with noise from the registered `machinery.auction` RNG stream, ±10% (`AUCTION_MARKET_NOISE_PCT = 0.1`, line 1826); age constants at lines 1835–1837.
  - `auctionSettlement(gross, 15000)` (line 2106) = 3% commission + 15,000¢ transport, net floored at 0; `AUCTION_RELIST_COST_CENTS = 7,500` (line 1829) is charged once at failed reserve, relisting free (`machinery-auction.ts` lines 234–286, 390–505).
- **Handler/engine mutation:** `sell_machine` posts cash debit + equipment credit + gain/loss lines once (lines 1531–1578), removes the asset via `sellMachine(..., {cashAlreadyPosted: true})` (line 1580) and closes open listings (line 1584). Auction settle mirrors the same quote and also uses auction gross with reserve gate.
- **Scheduler/Night caller:** none at sale time; Night machinery pass repossesses expired leases (line 679), and auction listings are settled by tools, not a Night automator.
- **Persisted state/invariants:** `machine.resaleValueCents`, `machine.condition`, `engineHours`, `finance.cashCents`, `ledger`, auction listing status/fees, inventory; invariants post-invoke/tick.
- **Observation/alert:** `get_machinery_status` and sale results expose `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents`, `lossCents`, `ignoredArgs`.
- **Ledger/NAV settlement:** `scoring.ts#rawNavSums` sums `machine.resaleValueCents` (lines 780–783); a sale removes the asset and credits cash, so NAV counts proceeds **or** asset, never both.

## Entity-specific checks

- `resaleValueAtCondition` prices from persisted condition/hours — **PASS**.
- Auction applies 3% + 15,000¢ transport, 4%/year with 0.4 floor, ±10% noise and 7,500¢ relist — **PASS**.
- Private sale, auction and relist consume the same condition truth — **PASS** (all quote from `machineSaleQuoteCents`/`auctionRealisedGrossCents` on persisted state; caller labels ignored).
- `postLedgerEntry` posts cash/inventory once — **PASS** (balanced postings + `cashAlreadyPosted`).
- `scoreFarmRun` counts asset or proceeds, never both — **PASS** (`scoring.ts` machinery sum + sale removal).
- Acquisition NAV basis sane — **FAIL (ST-USED-NAV)**: 787,500¢ paid → 326,250¢ booked resale at acquisition.

## Findings

- [ST-USED-NAV](findings-and-fixes.md#st-used-nav--used-purchase-books-326250%C2%A2-nav-against-787500%C2%A2-paid) — Medium (originates in Stage 2, visible here in NAV).

## Resolved since prior audit

No prior stage-11 finding was re-confirmed as resolved; the used-NAV item remains open with the same arithmetic as the historical lead, documented under ST-USED-NAV.

Back to the [pack index](README.md).
