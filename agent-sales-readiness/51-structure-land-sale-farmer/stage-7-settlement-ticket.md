# Stage 7 — Settlement ticket

The persona expects a settlement ticket that derives a quote from the engine and posts cash/receivables, rejecting any caller-supplied price. **There is no settlement-ticket abstraction for land**, and `sell_land` does the opposite of caller-price rejection: it accepts `salePriceCents` from the invocation and debits cash with it. There is no receivable (sale is immediate cash), no buyer-standing effect, and no engine quote lookup.

## What works

- `sell_land` posts a balanced ledger entry via `postLedgerEntry` (`src/farmbench/tools/registry/leases.ts:367-392`): `cash` debit for `salePriceCents` (`:373-376`), `land` credit for `bookBasisCents` (`:377-381`), and an `other_income` credit for a positive realized gain (`:382-390`). `finance.cashCents` is recomputed from the ledger balance (`:397-400`), so cash is real state, not a display value.
- Rejections are structured and early: unknown parcel (`:312-314`), non-owned tenure (`:315-321`), growing crop (`:322-332`), invalid price/basis (`:340-360`). No ledger is written on any rejection path. [[lat.md/tool-domains#Result codes]]
- `buy_land` demonstrates the correct pattern: a fully engine-derived price (`parcel.purchase_price_cents_per_acre * parcel.acres`, `:210`) with no caller price argument, explicit closing costs (`:214`), cash-sufficiency check (`:216-225`) and balanced posting (`:226-242`).
- For contrast, `sell_machine` derives its quote from engine state (`resaleValueCents * condition/100 * 0.75`, `src/farmbench/tools/registry/machinery.ts:499-501`) and nets it through `auctionSettlement` (`:504-505`) with no caller price — [[lat.md/machinery-labor#Acquisition and auctions]].

## What is broken or missing for an AI agent

- **F-04 — caller price is accepted, not rejected.** `rawSale = input['salePriceCents'] ?? input['sale_price_cents']` (`leases.ts:333-339`) and the fallback schema publishes those keys, so the public tool surface can set cash directly. There is no comparison against `held.marketValueCents`, a catalog band, or a market system quote (`src/farmbench/engine/markets.ts#sellSpotLot`, [[lat.md/events-markets#Markets and prices]]). A caller can report an arbitrary gain and mint NAV via `other_income`.
- **F-03 — no settlement ticket.** Unlike grain delivery's `buildSettlementTicket` / `elevatorSettlementCents` path ([[lat.md/marketing-channels#Elevator and freight]]), there is no object recording quote, basis, costs, net proceeds and buyer for a land sale — only the memo string at `leases.ts:370` and a five-field `data` result (`:409-415`). An agent cannot audit the settlement after the fact.
- **No receivables or standing.** Proceeds are immediate cash (`:373-376`); no `receivables` posting and no `adjustReputation` call as used in land-auction renegotiation (`src/farmbench/tools/registry/land-auctions.ts:562-568`). The doc's "buyer standing" outcome is absent for this path.
- **No work-order binding.** `sell_land` is an immediate tool, not a work order, so it cannot be queued/rescheduled; the agent must have all preconditions true in the same tick. This is acceptable for a sale but is undocumented in the tool description (`leases.ts:304-305`).

## How to fix

- Introduce a `landSaleQuoteCents(state, parcelId)` engine helper (catalog band or `marketValueCents` with a published revaluation rule) and ignore caller-supplied `salePriceCents`/`costBasisCents`; return a `rejected` code with `reason: 'caller pricing not accepted'` when they are present, so the rejection is observable.
- Build a `LandSaleTicket` (parcel, quote, basis, sale closing costs, net cash, gain, day) and store it on the land seam; post cash net of costs and echo the ticket in `data` and `get_observation`.
- Add a fixed-seed test that attempts `sell_land` with an inflated price and asserts the engine quote is used, cash/receivables/NAV reconcile, and a rejection is returned for the override.

## Evidence

Source-verified: `leases.ts:210,214-242,312-360,367-392,397-415`; `machinery.ts:477-521`; `land-auctions.ts:562-568`; `markets.ts#sellSpotLot`; `elevator.ts#buildSettlementTicket` ([[lat.md/marketing-channels#Elevator and freight]]); `input-schema-fallbacks.json` (`tools.sell_land`). The seed-1 probe ran a completed year but the scripted driver makes no `sell_land` call, so posting behaviour is source-traced, not probe-observed.
