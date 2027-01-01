# Stage 5 — Cull outlets

> **Post-remediation status (2026-12-31):** DC-03, DC-04, DC-06 and DC-07 are implemented and verified — shared class-curve pricing, advertised `auction`/`processor_delivery`, published cull payout, and scoped `cull_livestock` schema. The audit below is retained as the pre-remediation snapshot.

Compare `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`,
`send_to_processing`, `process_livestock`, and `sell_product`: slot capacity,
commissions, bid spreads, receivables, inventory lots, and all-outlet sale-gate
parity.

Evidence class: `source-verified`. Runtime: not re-probed.

## Outlet matrix

| Outlet | Price basis | Class curve? | Fees / deductions | Settlement | Gate parity |
|---|---|---|---|---|---|
| `cull_livestock` (`animal-care.ts:997`) | `defaultCullPriceCentsPerHead` (weight × species cull price × condition) | **No** (class only advisory) | `transportWelfare(standard, 4h)` payout multiplier (~0.97) | immediate cash via `recordSale` | yes (`liveHeadSaleGateBlock`) |
| `manage_livestock action=sell` (`registry-livestock.ts:2770`) | `cullQuoteForHerd` = class curve × procedure × per-animal weight | yes | commission from buyer standing `auctionFeeSchedule` (2 % standard), transport multiplier, transport mortality | immediate cash via ledger | yes |
| `manage_livestock action=auction` (`registry-livestock-depth.ts:270`) | `auctionBidsForState` over `AUCTION_BID_SPREAD_FRACTION = 0.16`, reserve 15 % of welfare-adjusted base | yes (base is welfare-adjusted class value) | ring commission + yardage (150 c/head) + shrink, buyer standing via `auctionFeeSchedule` | immediate cash, `AUCTION_UNSOLD` if no bid clears reserve | yes (+ lot hold) |
| `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:513`) | state grade / cull quote / processor standing | yes | processor transport, late-sale discount, `processorStanding.priceMultiplier` | receivable scheduled on slot day, settled by Night `settleDueProcessing`; `missedPickupCents` write-off | yes (+ lot hold + residue test + welfare floor) |
| `send_to_processing` (`markets.ts:1880`) | state grade; beef/dairy `cullQuoteForHerd`, layers `spent-hens`, sheep lamb cull value | yes | processor transport, `processorStanding`, late-sale discount, certification premium | **receivable**, settled on `slotDay` by Night; `processorDeliveryAcceptance` and finite slot capacity | yes |
| `process_livestock` (`animal-care.ts:~1200`) | state grade (`calfCullGrade`, `beefCarcassGradeForHerd`, etc.) | yes (grade ladder) | transport; mints an inventory lot of graded product | inventory lot → `sell_product` | yes |
| `sell_product` (`registry-livestock-sales.ts:481`) | `settledLotPriceCents` from persisted lot grade | n/a (product lot) | lot/settlement gates; milk hold | cash | product-lot gates |

Slot capacity for processor paths:
`processorDeliverySlots` (`livestock-processing.ts:847`),
`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500`
(`livestock-processing.ts:97`), `processorPickupFromSale` (`:529`). Auction
economics: `AUCTION_BID_SPREAD_FRACTION = 0.16` (`:43`), `auctionFeeSchedule`
(`:581`), `auctionBidsForState` (`:1233`). Caller economics (commission,
spread, price, grade, weight bounds) are ignored/echoed and cannot mint value
(`ignoredArgs` on every outlet).

## DC-03 — outlet price inversion (High)

`cull_livestock` does not call `cullQuoteForHerd`. For a dairy cow whose state
cull class is `dairy_cow` (discount 0.60):

- `cull_livestock` pays `default × 0.97`.
- `manage_livestock action=sell` pays `default × 0.60 × 0.97 × (1 − 0.02) ≈
  default × 0.570`.
- `send_to_processing` pays roughly the same class-curve base times processor
  standing and a receivable delay.

`cull_livestock` therefore pays **~70 % more than the state-quoted sell outlet**
for exactly the animals the state classifies as culls. The observation's
`sales.culls[]` publishes the discounted `readQuoteCentsPerHead` and names
`manage_livestock action:sell` as the enabling tool, while the best-paying
outlet is not the one named and ignores the signal. The agent's instruction to
"route culls to the best-paying outlet" collapses to always using
`cull_livestock`, and the class discipline (`DC-02`/stage 2) has no price
effect there.

Source symbols: `animal-care.ts#cull_livestock` (`:1070-1077` price, `:1111-1125`
advisory class), `registry-livestock.ts#cullQuoteForHerd` (`:2625`),
`livestock-breeding.ts#defaultCullPriceCentsPerHead` (`:135`).

## DC-04 — auction / processor_delivery are not advertised (Medium)

`manage_livestock` has no hand-written `inputSchema`; its provider-visible
surface is the description in `livestock.ts:136` plus the generated fallback
argument keys (`input-schema-fallbacks.ts#fallbackArgKeysFor`). That description
lists `sell`, `depopulate`, `movement`, `feed`, … but **not** `auction` or
`processor_delivery`, and `MANAGE_LIVESTOCK_ACTIONS`
(`registry-livestock.ts:3660`) — the exported "agent-advertised" enum — is also
missing both and has no caller. `manageLivestockDepth` does implement them
(`registry-livestock-depth.ts:270,513`) and the dispatch validation accepts any
`action` string, so an agent that guesses the action succeeds, but it is not
discoverable from the published tool surface. The processor/auction outlet is
therefore "exposed" only to a caller that already knows the name.

## DC-06 — no pre-trade quote for cull_livestock (Low)

`get_observation.sales.culls` gives a class-curve quote for the *sell* outlet
but no number for the `cull_livestock` payout (`defaultCullPrice × 0.97`).
`cull_livestock` returns price only after the head is gone. An agent cannot
compare outlets in advance.

## `sell_product` / `process_livestock` (product lots)

- `process_livestock` gates via the same `livestockSaleGate`, derives the grade
  from persisted state (`calfCullGrade` + species grade helpers), and mints an
  inventory lot with provenance (not a source of cash).
- `sell_product` runs the lot food-safety hold, `lotSettlementGuard`,
  `settledLotPriceCents`, milk hold, traceability, withdrawal, residue and milk
  outlet checks before crediting cash. It is not a cull outlet for live cows.
- `sell_product` remains reachable for a livestock-product lot after the herd is
  gone (`availableToolsForState` special case), so a milk lot is never stranded.

## Gate verdicts

| Gate | Result |
|---|---|
| Exposed | **partial** — cull/sell are exposed; auction/processor_delivery are implemented but absent from the published action list (DC-04) |
| Reachable | pass for sell/cull/processor/send_to_processing; auction/processor_delivery require a guessed action string |
| Executed | pass — all outlets route to real handlers and post state |
| Effective | **partial** — fee/spread/commission are engine-derived and caller-proof, but the outlets disagree on the cull-class price (DC-03) |
| Observable | **partial** — cull_livestock has no quote; observation names only the sell outlet (DC-06) |
| Settled / durable | pass — cash vs receivable settlement exists and Night posts it; `missedPickupCents` writes off the shortfall once |
| Repeatable | pass — slots reset daily; second cycle uses fresh slot rows |

## Cross-stage links

- Sale-gate parity detail: [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md)
- NAV / receivable settlement: [stage-7-profit.md](stage-7-profit.md)

