# Stage 10 — Resale, auction and NAV

**Gate result: Partial.** Resale and auction derive from real condition/hours, the 3% commission + 15,000¢ transport + 4%/yr with 0.4 floor + ±10% noise + 7,500¢ relist are all present, and sale posts once with status guards. Two distortions remain: "age" is proxied by engine hours (a tank has no meaningful hours), and a leased tank is neither returned nor flagged, so the auction's `LEASED_MACHINE` guard is dead.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| `resaleValueAtCondition` prices from stable full-condition basis × condition | source-verified | `src/farmbench/engine/machinery.ts:266-278`, `:255-263`, `:305-315` | Effective |
| Auction: 3% commission, 15,000¢ transport | source-verified | `machinery.ts:1107-1109`, `:1300-1319` | Effective |
| 4%/yr depreciation, 0.4 floor, ±10% noise, 7,500¢ relist | source-verified | `machinery.ts:1111-1123`, `:1195-1248`, `:1251-1265` | Effective |
| No double-post; `sold`/`withdrawn` closed, relist required | source-verified | `src/farmbench/tools/registry/machinery-auction.ts:131-147`, `:270-295`; `src/farmbench/tools/registry/machinery.ts:541-547,597-610` | Settled |
| Age from engine hours (`/1000`), no acquisition date | source-verified | `machinery.ts:1125-1136`; new tank hours 0 → age 0; used tank hours 2000 → age 2 immediately (`machinery.ts:435`) | Effective — distortion |
| Leased tank lacks `leased: true`; auction guard dead | source-verified | `machinery.ts:785-811` vs `machinery-auction.ts:44-50` | Effective — **fails** |
| `scoreFarmRun` counts machinery resale; no machinery-lease liability | source-verified | `src/farmbench/engine/scoring.ts:461-462`, `:84-85` | Settled |

## Full trace

**Public tool / exact schema.** `sell_machine` (`machinery.ts:511`, keys `machineId`/`machine_id`), `list_machine_auction` (`machinery-auction.ts:29`, keys include `machineId`, `reservePriceCents`/`reserve_price_cents`), `settle_machine_auction` (`machinery-auction.ts:115`, keys `listingId`/`listing_id`/`id`), `relist_machine_auction` (fee), `get_machinery_status` readback. `quotes` tool exposes `auctionRealisedGrossCents`/`auctionSettlement` read-only (`src/farmbench/tools/registry/quotes.ts:431-447`).

**Registration / availability predicate.** All single-registered through `machineryToolEntries` (which spreads `auctionToolEntries`, `repairToolEntries`, `configureMachineToolEntry`: `machinery.ts:634-679`); uniqueness at `registry.ts:432-441`. Phase M/A/E.

**Handler.** `sell_machine` checks lien and work-order binding, quotes `machineSaleQuoteCents`, nets `auctionSettlement`, computes book value/gain/loss, posts one balanced entry, and removes the machine via `sellMachine(..., cashAlreadyPosted:true)` (`machinery.ts:517-630`). Auction list/settle: validate listing, derive book from `fullConditionValueCents`, draw seeded hammer on `machinery.auction` stream, check reserve, post settlement once, mark listing `sold`, remove machine (`machinery-auction.ts:121-300`).

**Engine mutation.** `realisticResaleValueCents` applies condition once, then hours depreciation via `appraisalResaleCents` and age depreciation via `machineAgeYears`, plus the 0.25 resale haircut (`machinery.ts:305-315`, `:1143`). `withRecomputedResale` is the single condition-write site (`:286-298`).

**Scheduler / Night caller.** No Night caller for resale; disposal is purely tool-driven. Auction status lives in `state.machineAuctions`, bounded by `FOUNDATION_BOUNDS.maxMachineAuctions` (`machinery-auction.ts:66-75`).

**Persisted state + invariants.** Machine removal, listing status, ledger postings persist; `assertStateInvariants` validates ledger balance and id uniqueness. No invariant prevents a leased machine from being sold after expiry, and no `leased` flag is written.

**Observation / alert.** `get_machinery_status` reports `saleQuoteCents`, `bookValueCents`, `estimatedAgeYears`, `conditionAtResaleCents` (`machinery.ts:293-299`); quotes tool previews auction gross/net. No alert that a leased tank is nearing return.

**Ledger / NAV settlement.** One balanced posting per sale (cash debit; equipment credit; other_income/ equipment_disposal_loss for gain/loss) (`machinery.ts:559-606`, `machinery-auction.ts:232-279`). `scoreFarmRun` adds `resaleValueCents` (`scoring.ts:461`).

**Evidence class:** `source-verified`; catalog constants `committed-artifact` where dated data is cited; no `runtime-probed` evidence.

## Findings

- **BT-11 (Medium)** — `machineAgeYears` derives age from engine hours; a used tank bought this year with 2,000 h is immediately treated as 2 years old (8% auction depreciation), while a new tank (0 h) never ages in auction regardless of calendar years. Fix: persist `acquiredYearIndex/acquiredDay` at `machinery.ts:430-462` and compute true calendar age in `machineAgeYears`, keeping hours depreciation separate.
- **BT-03 (High, cross-stage)** — no lease return and no `leased` flag, so `LEASED_MACHINE` guard never fires and the asset persists at zero book value.
- **BT-05 (cross-stage)** — maintenance charges reduce real cash and resale; resale basis is stable so no NAV compounding.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-11 | A used tank bought on day 1 realises auction value based on 0 calendar years of ownership, with hours depreciation applied separately; a new tank held 2 years shows 8% age depreciation. | Current: used tank starts at age 2; new tank stays age 0 for the whole run. |
| BT-03 | Leased tank flagged `leased: true`; `list_machine_auction` rejects it; at expiry the night pass removes it and stops rent. | Current: lease never flags or returns; machine remains in fleet and auction guard never fires. |
| Core sale | Sell then re-sell same `machineId`: second call returns `UNKNOWN_MACHINE`. Auction `sold` listing re-settle returns `AUCTION_CLOSED`. | Already holds in source. |
