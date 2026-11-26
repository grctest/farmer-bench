# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional.** Resale/auction maths and settlement tools are live and single-post, and scoring counts machine resale. But the catalog 600,000¢ anchor is not the engine basis, the lease-return seam is unwired, and direct-sale and auction use different bases. Runtime not re-probed.

## Persona trace

The agent resells or auctions the condition-60 cultivator at true condition, expects 3% commission + 15,000¢ transport, 4%/yr depreciation with 0.4 floor, ±10% noise, 7,500¢ relist, NAV inclusion, lease return, and no double posting across a tick/year boundary.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `sell_machine` (`machinery.ts:511-633`), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`machinery-auction.ts:25-428`); schemas `machineId`, `listingId`, `reservePriceCents` | source-verified | Exposed | Pass |
| Registration / availability predicate | `auctionToolEntries` spread once at `machinery.ts:634`; `lienSaleGuard`, `boundMachineIds` gates (`machinery.ts:526-547`; `machinery-auction.ts:44-75`) | source-verified | Reachable | Pass |
| Handler | `sell_machine.invoke` computes `machineSaleQuoteCents`, `auctionSettlement`, book/gain/loss and posts once (`:548-630`); auction tools list/settle/relist with status guards (`machinery-auction.ts:121-315,327-425`) | source-verified | Executed | Pass |
| Engine mutation | `resaleValueAtCondition` (`machinery.ts:266-278`) uses `fullConditionValueCents`; `realisticResaleValueCents` (`:305-315`) applies hours/age + 25% haircut via `appraisalResaleCents` (`transaction-friction.ts:127-142`); `auctionRealisedGrossCents` (`machinery.ts:1195-1248`) `book × condition/100 × hoursFactor(1/(1+h/4000)) × ageFactor(max(0.4,1-0.04×age)) × (1±0.10)` on `machinery.auction` stream; `auctionSettlement` (`:1300-1319`) 3% + 15,000¢; `AUCTION_RELIST_COST_CENTS=7500` (`:1115`) | source-verified | Effective | Pass (maths) / Fail (FC-03) |
| Scheduler / Night caller | `machineryLeaseNight` (`finance/obligations-night.ts:335-383`) settles rent but does not return leased machines (FC-04); disposal is synchronous via tools | source-verified | Settled | Fail (FC-04) |
| Persisted state + invariants | `state.machineAuctions` listing status `open/relisted/not_sold/sold/withdrawn`; `MachineState.leased` exists (`land-state.ts:40`) but `lease_machine` never stamps it (`machinery.ts:785-811`) | source-verified | Settled | Fail (FC-04) |
| Observation / alert | `get_machinery_status` exposes resale, full-condition basis, book value, sale quote, age (`machinery.ts:291-299`); auction result data returns gross/commission/transport/noise | source-verified | Observable | Pass |
| Ledger / NAV settlement | `scoreFarmRun` NAV machinery = Σ `machine.resaleValueCents` (`scoring.ts:461-464`); forced-liquidation haircut `machinery: 0.75` (`:658`); `sell_machine`/auction post `cash`/`equipment`/gain/loss once and remove machine | source-verified | Settled | Pass |
| Exact anchor caveat | `scenario.ts:42` `STARTING_FLEET_VALUE_FACTOR=0.6`; starting cultivator state resale = 216,000¢, full basis 360,000¢ — not the catalog 600,000¢ anchor (`equipment.json:937-941`) | source-verified | Effective | Fail (FC-03) |

## Full trace

1. **Public tool/action + schema**: direct sale and the three auction tools are exposed with engine-derived terms; `reservePriceCents` is caller-supplied but validated as a safe non-negative integer.
2. **Registration/availability**: lien and in-use guards prevent disposing pledged or working machines; specific codes name `release_lien`.
3. **Handler → engine mutation**: condition is applied once through the resale helper; auction draws are seed-addressed; settlement nets commission and transport; machine is removed on a cleared sale.
4. **Scheduler/Night caller**: no Night sale path; lease rent settles but expiry does not return the asset.
5. **Persisted state/invariants**: listing status prevents double settlement; idempotency prevents replay.
6. **Observation/alert**: status discloses all value bases.
7. **Ledger/NAV**: single balanced posting; NAV line is the persisted resale.
8. **Evidence class**: `source-verified`; published reference figures elsewhere are `committed-artifact`.

## Gate assessment

Exposed/Reachable/Executed/Observable/Settled(direct sale) Pass; Effective **Fail** for anchor basis (FC-03); Settled **Fail** for lease return (FC-04); Repeatable not re-probed. Note: direct sale uses `realisticResaleValueCents` (25% haircut), auction uses `fullConditionValueCents`; both are engine-derived but not the same basis, which an agent reasoning about "the 600,000¢ anchor" cannot infer from one number.
