# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional.** Resale, auction maths, commission/transport/relist and NAV inclusion are real and once-only. Lease disposal is broken: no expiry return removes the asset, and the auction's `machine.leased === true` guard never fires because the lease handler stamps `leased: true` only in its *return data*, not on the machine.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Resale from condition/hours | `resaleValueAtCondition` + `realisticResaleValueCents` (appraisal haircut, hours/age) | `src/farmbench/engine/machinery.ts:255-315,1145-1153` | source-verified |
| Auction 3% + 15,000¢ transport | `AUCTION_COMMISSION_RATE=0.03`, `AUCTION_TRANSPORT_CENTS=15_000`, `auctionSettlement` | `machinery.ts:1106-1109,1298-1319` | source-verified |
| 4%/yr, 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04`, `AUCTION_MIN_AGE_FACTOR=0.4` | `machinery.ts:1120-1128,1226-1229` | source-verified |
| ±10% noise | `AUCTION_MARKET_NOISE_PCT=0.1`, seeded `machinery.auction` draw | `machinery.ts:1111-1112,1230-1247` | source-verified |
| 7,500¢ relist | `AUCTION_RELIST_COST_CENTS=7_500`, posted once per `not_sold → relisted` transition | `machinery.ts:1115`; `src/farmbench/tools/registry/machinery-auction.ts:337-345,388-413` | source-verified |
| NAV counts asset + receivable | `computeDetailedNav` sums machine resale; `receivables` from ledger | `src/farmbench/engine/scoring.ts:461-462,488,549-579` | source-verified |
| No double sale | `sold`/`withdrawn` → `AUCTION_CLOSED`; `not_sold` → `NEEDS_RELIST` until relisted; sell_machine removes the machine | `machinery-auction.ts:131-147,280-295`; `src/farmbench/tools/registry/machinery.ts:541-552` | source-verified |
| Lease return / guard | No return at expiry; guard checks `machine.leased === true` but lease machine object never sets it | `src/farmbench/engine/finance/obligations-night.ts:335-383`; `src/farmbench/tools/registry/machinery.ts:785-811,821`; `machinery-auction.ts:44-50` | source-verified (defect MP-03) |
| Prompt symbol drift | No `configureToolEntries`; the exported entry is `configureMachineToolEntry` | `src/farmbench/tools/registry/machinery-configure.ts:19` | source-verified (Low, MP-12 area) |

## Full trace

- **Public tool / action + exact schema.** `sell_machine` (`machinery`, `sell`, `M/A/E`) with `machineId`; `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`machinery`, `M/A/E`) with `machineId`/`listingId`/`reservePriceCents` (`src/farmbench/tools/registry/machinery-auction.ts:25-35,113-122,319-327`). Generated closed fallback schemas apply.
- **Registration / availability predicate.** `machineryToolEntries` includes `auctionToolEntries` once (`src/farmbench/tools/registry/machinery.ts:634-635`); `TOOL_REGISTRY` enforces unique names (`registry.ts:431-441`); lien guard and `boundMachineIds` block in-use/pledged assets (`machinery.ts:526-547`; `machinery-auction.ts:158-172`).
- **Handler.** `sell_machine.invoke` uses `machineSaleQuoteCents`/`auctionSettlement` and posts gain/loss (`registry/machinery.ts:548-590`). Auction settlement recomputes seeded gross, checks reserve, then posts cash/equipment/gain/loss once and removes the machine (`machinery-auction.ts:174-295`). Relist posts the flat fee and changes status (`388-413`).
- **Engine mutation.** `withRecomputedResale` keeps condition/resale consistent (`machinery.ts:286-298`); `machineBookValueCents` caps in-run book by the equipment ledger balance (`1161-1176`).
- **Scheduler / Night caller.** No Night auction sale exists; `machineryLeaseNight` is the only lease-related Night pass and does not remove assets (`obligations-night.ts:335-383`).
- **Persisted state + invariants.** `machineAuctions` listing states and `relistCostCents` persist; machine ids unique and money safe-integer checked (`invariants.ts:795,896-904`).
- **Observation / alert.** `get_machinery_status` reports `saleQuoteCents`, `fullConditionValueCents`, `conditionAtResaleCents`, `estimatedAgeYears` (`registry/machinery.ts:291-299`); failed reserve returns `NEEDS_RELIST` with `relistFeeCents` (`machinery-auction.ts:206-221`).
- **Ledger / NAV settlement.** Auction/sale post cash debit + equipment credit + gain/loss once (`machinery-auction.ts:232-279`); relist posts contractor_expense/cash (`388-405`). NAV removes the machine when the array entry is filtered out (`machinery-auction.ts:289-293`; `scoring.ts:461-462`). A leased machine has zero basis, so no cash is minted by disposing of it, but it is wrongly disposable.
- **Exact symbols / evidence class.** All **source-verified**; no runtime seed-specific auction draw was probed.
