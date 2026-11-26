# Stage 11 — Resale, auction and NAV

**Stage verdict:** **Partially functional**. Private sale, auction settlement, relist fee, depreciation/noise math and once-only NAV are source-verified and consume persisted condition/hours. The leased planter never returns and the `leased` sale guard never fires (PP4-05); machinery tool schemas hide the auction reserve argument (PP4-04).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Effective — `resaleValueAtCondition` from persisted condition/hours | `engine/machinery.ts:256-315,1151-1153`; `withRecomputedResale` `:286-298` | source-verified | PASS |
| Effective — auction 3% + 15,000¢, 4%/yr with 0.4 floor, ±10%, 7,500¢ relist | `machinery.ts:1107-1123,1195-1248,1300-1319`; `machinery-auction.ts:381-405` | source-verified | PASS |
| Reachable — private/auction/relist consume same condition truth | `tools/registry/machinery.ts:517-630`; `machinery-auction.ts:25-428` | source-verified | PARTIAL — lease guard dead (PP4-05) |
| Settled — cash/inventory/asset post once | `machinery.ts:559-610`; `machinery-auction.ts:232-295` | source-verified | PASS |
| Settled — NAV counts asset or proceeds, never both | `scoring.ts:461-462,549-571`; `equipment-acquisition.ts:47-68` | source-verified | PASS |
| Economic — leased unit returns / cannot be sold | `machinery.ts:785-836`; `obligations-night.ts:335-383`; `machinery-auction.ts:44-50` | source-verified | **FAIL — PP4-05** |
| Exposed — auction reserve in schema | `machinery-auction.ts:76-92`; generated schema missing `reservePriceCents` | source-verified | **FAIL — PP4-04** |

## Full trace

- **Public tool / action + exact schema.** `sell_machine` (`tools/registry/machinery.ts:511-516`), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`tools/registry/machinery-auction.ts:29-34,115-120,321-326`). `reservePriceCents` is read at `:76-92,364-380` but absent from generated schemas (PP4-04); `listing_id`→`listingId` alias is normalized (`registry-types.ts:206-269`).
- **Registration / availability predicate.** `sell_machine` is in `machineryToolEntries` (`:634`), auction entries at `:634` spread; all phase M/A/E; guards: lien release (`machinery.ts:526-540`), `boundMachineIds` in-use (`:541-547`), auction `machine.leased === true` (`machinery-auction.ts:44-50` — dead for leased machines, PP4-05), duplicate listing, auction cap (`machinery-auction.ts:54-75`).
- **Handler.** `sell_machine` computes `grossCents = machineSaleQuoteCents(machine)` and `auctionSettlement(gross)` → net proceeds, book value and gain/loss (`machinery.ts:548-558`), builds balanced entries (`:559-596`), posts once (`:597-606`), removes the asset via `sellMachine(..., { cashAlreadyPosted: true })` (`:607-610`). Auction `settle_machine_auction` derives `bookCents = fullConditionValueCents(machine)`, calls `auctionRealisedGrossCents` on the `machinery.auction` seeded stream, checks reserve, then posts net cash and removes the asset (`machinery-auction.ts:174-295`). Failed reserve → `not_sold` with `relistFeeCents` (`:199-221`); relist posts 7,500¢ (`:381-405`).
- **Engine mutation.** `resaleValueAtCondition = fullBasis × clamp(condition)/100` (`machinery.ts:266-278`); `realisticResaleValueCents` applies hours/age depreciation and the 0.25 sale haircut (`:305-315`); `auctionRealisedGrossCents = book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−0.04×ageYears) × (1±0.10)` (`:1195-1248`); `auctionSettlement` nets 3% commission + 15,000¢ transport (`:1300-1319`); `sellMachine` filters the machine out (`equipment-acquisition.ts:47-68`).
- **Scheduler / Night caller.** No Night sale pass; sales are synchronous agent actions. `boundMachineIds` prevents sale of a machine bound to an active order; `lienSaleGuard` gates collateral (`machinery.ts:526-540`); Night lease pass only clears payments (`obligations-night.ts:335-383`).
- **Persisted state + invariants.** Machine removed from `machinery.machines`, `machineAuctions` listing status `sold`/`not_sold`/`relisted` persisted; ledger balanced by `assertLedgerBalanced` and `assertStateInvariants` enforces cash=ledger (`invariants.ts:699-700`); `sellMachine` with `cashAlreadyPosted` prevents double cash mutation (`equipment-acquisition.ts:60-67`).
- **Observation / alert.** `get_machinery_status` exposes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears` (`tools/registry/machinery.ts:291-299`); auction listing data echoes `grossCents`, `noisePct`, `reserveMet`, `proceedsCents` (`machinery-auction.ts:297-313`).
- **Ledger / NAV settlement.** Private and auction sales post `cash`, remove `equipment` book value, and book gain/loss to `other_income`/`equipment_disposal_loss` (`machinery.ts:559-596`; `machinery-auction.ts:232-269`); scoring's machinery bucket sums surviving `resaleValueCents` (`scoring.ts:461-462`) so a sold machine is not double-counted. A leased unit's zero basis keeps NAV unchanged but it is never removed (PP4-05).

Linked findings: PP4-04, PP4-05.
