# Stage 10 — Resale, auction and NAV

Scope: condition/hours resale, auction commission/transport/depreciation/noise/relist, NAV buckets, lease return, double-posting. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: resale and auction math are live and balanced; lease expiry has no return consumer and stored resale can be corrupted by cold exposure.
- Economic result: disposal nets 3% commission + 15,000¢ transport; entity profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `resaleValueAtCondition` prices from real condition and hours | source-verified | `resaleValueAtCondition` `machinery.ts:266-278`; `realisticResaleValueCents` `:305-315` (hours/age/haircut) | pass |
| Auction: 3% commission + 15,000¢ transport, 4%/yr depreciation, 0.4 floor, ±10% noise | source-verified | `AUCTION_COMMISSION_RATE` `machinery.ts:1107`, `AUCTION_TRANSPORT_CENTS` `:1109`, `AUCTION_AGE_DEPRECIATION_PER_YEAR` `:1121`, `AUCTION_MIN_AGE_FACTOR` `:1123`, `AUCTION_MARKET_NOISE_PCT` `:1112`; `auctionRealisedGrossCents` `:1195-1248` | pass |
| 7,500¢ relist on failed sale | source-verified partial | `AUCTION_RELIST_COST_CENTS = 7500` `machinery.ts:1115`; charged in `relist_machine_auction` `tools/registry/machinery-auction.ts:391-421`, failed-sale branch only records `not_sold` (`:199-220`) | **partial** (BALER-018) |
| `scoreFarmRun` counts implement and receivables alongside bale inventory | source-verified | `scoring.ts:452-463` (inventory/machinery), `:488` (receivables), `:568-601` (totals) | pass |
| Lease return removes the implement | committed-artifact intent vs source | expiry stamped `tools/registry/machinery.ts:834-835`; no consumer/tool found | **fail** (BALER-007) |
| No double sale across tick/year boundary | source-verified | `sell_machine` filters the machine out (`equipment-acquisition.ts:53-67`); `auctionSettlement` operates on live listing status (`machinery-auction.ts:115-318`); `DUPLICATE_MACHINE` id guard `tools/registry/machinery.ts:359-363` | pass |

## Full trace

- **Public tool/action + exact schema** — `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` `tools/registry/machinery.ts:511-633` and `tools/registry/machinery-auction.ts:25-428` (keys `machineId`, `reservePriceCents`, `listingId`) [source-verified].
- **Registration / availability predicate** — `auctionToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts:634`); phase `M/A/E`; leased kit rejection at `machinery-auction.ts:48` [source-verified].
- **Handler** — `sell_machine` computes `machineSaleQuoteCents`, `auctionSettlement`, gain/loss and posts once (`tools/registry/machinery.ts:517-630`); auction handler draws seeded hammer and nets fees once (`machinery-auction.ts:178-318`) [source-verified].
- **Engine mutation** — `sellMachine` removes asset and credits cash only when `cashAlreadyPosted !== true` (`equipment-acquisition.ts:47-68`); auction marks listing settled [source-verified].
- **Scheduler / Night caller** — none; disposal is synchronous tool mutation. Scoring runs as reporting pass in `tick.ts:41` [source-verified].
- **Persisted state + invariants** — machine list and auction listing seam; `assertStateInvariants` machine-id uniqueness `invariants.ts:795` and safe-integer money `:892-902` [source-verified].
- **Observation / alert** — `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears` (`tools/registry/machinery.ts:291-299`); `buildObservation` asset-sales quotes (`observe.ts:1206-1228`) [source-verified].
- **Ledger / NAV settlement** — sale posts `cash`, `equipment`, `other_income` or `equipment_disposal_loss` (`machinery.ts:559-606`); scoring machinery/inventory/receivables buckets `scoring.ts:452-488` [source-verified].
- **Exact source symbols** — `resaleValueAtCondition`, `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `auctionSettlement`, `auctionMeetsReserve`, `auctionHammerWithReserve`, `auctionAgeYears` (`machinery.ts:266-278,1151-1153,1195-1319,1130-1136`); `sellMachine` (`equipment-acquisition.ts:47-68`); `scoreFarmRun` (`scoring.ts`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | four disposal tools registered once [source-verified] |
| Reachable | Pass | cash, lien, in-use and listing-state gates [source-verified] |
| Executed | Pass | handlers post and remove asset |
| Effective | Partially | resale uses real condition; stored resale corrupted by cold exposure (BALER-006) |
| Observable + recoverable | Pass | quotes and relist path exposed [source-verified] |
| Settled + durable | Partially | no double sale; lease never returned |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-006 (Critical), BALER-007 (High), BALER-018 (Low). See `findings-and-fixes.md`.
