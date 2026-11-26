# Stage 10 — Resale, auction and NAV value

This stage asks whether the second unit can be sold/auctioned through engine-derived economics with a single cash/receivable/NAV posting and a lien-release gate, without disturbing the first truck.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `sell_machine` uses `machineSaleQuoteCents` = `realisticResaleValueCents` and `auctionSettlement` (3% + 15,000¢ transport) | source-verified | `tools/registry/machinery.ts:548-552`; `engine/machinery.ts:1151-1153`, `:1300-1319` (`:1112`, `:1109`) | Effective | Pass |
| `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` registered once, phase M/A/E | source-verified | `tools/registry/machinery-auction.ts:25-428` | Exposed | Pass |
| Auction gross = book × condition × hours × age × ±10% noise; age −4%/yr floor 0.4 | source-verified | `machinery.ts:1195-1248` (`:1226-1229`, `:1237-1238`), `:1121-1123` | Effective | Pass |
| Reserve gate (`auctionMeetsReserve`) → `not_sold` then relist; relist fee 7,500¢ | source-verified | `machinery.ts:1251-1265`, `:1271-1288`, `:1115`; `machinery-auction.ts:199-221`, `:381-405` | Effective | Pass |
| Lien-release gate at both direct sale and auction settlement/relist | source-verified | `machinery.ts:526-540`; `machinery-auction.ts:158-173`, `:348-363` (`engine/lender.ts#lienSaleGuard`) | Effective | Pass |
| Gain/loss posted with cash/equipment/other_income/disposal accounts; asset removed by `machineId` only | source-verified | `machinery.ts:559-610`; `equipment-acquisition.ts:47-68`; `machinery-auction.ts:232-295` | Settled | Pass |
| Caller cannot set the sale price (lot path analogue: caller price ignored) | source-verified | `machinery.ts:550` engine quote; `logistics.ts:1033-1041` for crop analogue | Effective | Pass |
| NAV includes every machine's resale value; forced-liquidation haircut 0.75 machinery | source-verified | `engine/scoring.ts:461-462`, `:658`, `:686`, `:1177` | Settled | Pass |
| Auction reserve is caller-supplied but bounded only as a non-negative integer (agent can set a low reserve to force a sale) | source-verified | `machinery-auction.ts:76-96`, `:364-380` | Effective | Pass (agent's own risk) |

## Full trace

**Public tool / action and exact schema.** `sell_machine` (`machinery`, `phase: M/A/E`) at `machinery.ts:509-633`; `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` at `machinery-auction.ts:25-428`; schema keys include `machineId`/`machine_id` (sell/list) and `listingId`/`listing_id`/`id` (settle/relist), `reservePriceCents`/`reserve_price_cents`.

**Registration / availability predicate.** Single registration each (`grep name:` confirmed); no availability predicate; dry-run wrapped (machinery domain). Auction tools spread into `machineryToolEntries` (`machinery.ts:634-635`).

**Handler.** `sell_machine.invoke`: machine by id, `lienSaleGuard`, `boundMachineIds` check (`MACHINE_IN_USE`), gross = `machineSaleQuoteCents`, `auctionSettlement` nets commission/transport, book value capped by equipment ledger, gain/loss entries, ledger post, `sellMachine(..., cashAlreadyPosted: true)` filters the machine by id. `list_machine_auction.invoke`: refuses leased/in-use/already-listed machines, validates optional reserve, appends a listing. `settle_machine_auction.invoke`: listing state checks, lien guard, engine-derived `bookCents = fullConditionValueCents(machine)`, `auctionRealisedGrossCents` with seeded `machinery.auction` stream keyed by machineId/day/year, reserve gate → `not_sold` or sale with commission/transport, removes the machine. `relist_machine_auction.invoke`: only `not_sold`, lien guard, 7,500¢ ledger posting, sets `relisted`.

**Engine mutation.** Only the addressed machine is removed; the first truck's record is untouched. `auctionSettlement` uses `Math.round(gross × 0.03)` commission and default 15,000¢ transport, floored net at 0. `realisticResaleValueCents` applies condition once through `resaleValueAtCondition`, then hours/age/haircut via `appraisalResaleCents` (`transaction-friction.ts`).

**Scheduler / Night caller.** Listing/settlement are synchronous tool actions; no Night caller. `completeReadyRepairs`/lay-up skip machines once sold because they are removed from the fleet.

**Persisted state + invariants.** `MachineState` removed from `state.machinery.machines`; `machineAuctions` listing rows with status; unique machine ids (`invariants.ts:794-797`); ledger balanced (`engine/ledger.ts#assertLedgerBalanced`).

**Observation / alert.** `get_machinery_status` exposes `saleQuoteCents`, `fullConditionValueCents`, `bookValueCents`, `conditionAtResaleCents`, `estimatedAgeYears` (`machinery.ts:291-299`), so the agent can price the decision.

**Ledger / NAV settlement.** Single posting for cash/equipment/gain/loss; NAV machinery bucket drops by the machine's resale value; forced-liquidation haircut applied by `scoring.ts`. Sale does not mint: cash comes from a posted balanced ledger entry.

## Gate assessment

- **Exposed / Reachable / Executed / Effective / Settled — pass.** Auction economics are engine-derived and caller-proof; lien and in-use gates are specific.
- **Observable and recoverable — pass.** Reserve failure returns `not_sold` + `relistFeeCents` and `NEEDS_RELIST` on re-settle.
- **Repeatable and economical — pass by construction.** The same second-truck `machineId` can be listed, failed, relisted and sold; seed-addressing makes the hammer reproducible. Actual profitability remains stage 12.

Evidence class: **source-verified**; runtime **not re-probed**.
